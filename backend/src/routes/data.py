import os
import json
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from src.models.enhanced_data_submission import EnhancedDataSubmissionService, DataType
from src.models.data_submission import DataSubmissionModel, db
from datetime import datetime
import tempfile


data_bp = Blueprint("data", __name__)

# Store latest market report in memory (in production this should be Redis/DB)
latest_market_report = {
    "content": "No market data received yet.",
    "timestamp": None,
    "metrics": {},
}


@data_bp.route("/latest-market-report", methods=["GET"])
def get_latest_market_report():
    """Get the latest real-time market report."""
    return jsonify(latest_market_report)


# Initialize the enhanced data submission service
def get_data_service():
    return EnhancedDataSubmissionService(
        openai_api_key=os.getenv("OPENAI_API_KEY", ""),
        helius_api_key=os.getenv("HELIUS_API_KEY", ""),
        google_api_key=os.getenv("GOOGLE_API_KEY", ""),
        google_vertex_api_key=os.getenv("GOOGLE_VERTEX_API_KEY", ""),
        wandb_api_key=os.getenv("WANDB_API_KEY", ""),
        birdeye_api_key=os.getenv("BIRDEYE_API_KEY", ""),
    )


@data_bp.route("/submit", methods=["POST"])
def submit_data():
    """Submit training data for quality assessment and rating."""
    try:
        # Check if file is present
        if "file" not in request.files:
            return jsonify({"error": "No file provided"}), 400

        file = request.files["file"]
        if file.filename == "":
            return jsonify({"error": "No file selected"}), 400

        # Get additional metadata from form
        metadata = {}
        if "metadata" in request.form:
            try:
                metadata = json.loads(request.form["metadata"])
            except json.JSONDecodeError:
                return jsonify({"error": "Invalid metadata JSON"}), 400

        # Get submitter wallet address
        submitter_address = request.form.get("submitter_address")
        if not submitter_address:
            return jsonify({"error": "Submitter address required"}), 400

        # Read file content
        filename = secure_filename(file.filename)
        file_content = file.read()

        # Process the submission with AI enhancement
        service = get_data_service()
        result = service.process_enhanced_data_submission(
            file_content, filename, metadata
        )

        # Validate the enhanced submission
        issues = service.validate_enhanced_submission(result)
        if issues:
            return jsonify({"error": "Validation failed", "issues": issues}), 400

        # Save to database
        submission = DataSubmissionModel(
            submitter_address=submitter_address,
            data_hash=result.data_hash,
            data_type=result.data_type.value,
            data_size=result.data_size,
            filename=filename,
            ipfs_cid=result.ipfs_cid,
            quality_score=result.quality_metrics.overall_score,
            clawd_reward=result.clawd_reward,
            tier=result.tier,
            metadata=json.dumps(result.metadata),
            quality_metrics=json.dumps(
                {
                    "completeness": result.quality_metrics.completeness,
                    "accuracy": result.quality_metrics.accuracy,
                    "uniqueness": result.quality_metrics.uniqueness,
                    "richness": result.quality_metrics.richness,
                    "relevance": result.quality_metrics.relevance,
                    "timeliness": result.quality_metrics.timeliness,
                    "structure": result.quality_metrics.structure,
                    "metadata_quality": result.quality_metrics.metadata_quality,
                    "overall_score": result.quality_metrics.overall_score,
                }
            ),
            submitted_at=datetime.utcnow(),
        )

        db.session.add(submission)
        db.session.commit()

        return jsonify(
            {
                "success": True,
                "submission_id": submission.id,
                "data_hash": result.data_hash,
                "data_type": result.data_type.value,
                "data_size": result.data_size,
                "ipfs_cid": result.ipfs_cid,
                "quality_metrics": {
                    "completeness": result.quality_metrics.completeness,
                    "accuracy": result.quality_metrics.accuracy,
                    "uniqueness": result.quality_metrics.uniqueness,
                    "richness": result.quality_metrics.richness,
                    "relevance": result.quality_metrics.relevance,
                    "timeliness": result.quality_metrics.timeliness,
                    "structure": result.quality_metrics.structure,
                    "metadata_quality": result.quality_metrics.metadata_quality,
                    "overall_score": result.quality_metrics.overall_score,
                },
                "clawd_reward": result.clawd_reward,
                "tier": result.tier,
                "metadata": result.metadata,
            }
        )

    except Exception as e:
        current_app.logger.error(f"Error processing data submission: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@data_bp.route("/submissions", methods=["GET"])
def get_submissions():
    """Get all data submissions with optional filtering."""
    try:
        # Get query parameters
        submitter_address = request.args.get("submitter_address")
        data_type = request.args.get("data_type")
        min_quality = request.args.get("min_quality", type=float)
        tier = request.args.get("tier")
        limit = request.args.get("limit", 50, type=int)
        offset = request.args.get("offset", 0, type=int)

        # Build query
        query = DataSubmissionModel.query

        if submitter_address:
            query = query.filter(
                DataSubmissionModel.submitter_address == submitter_address
            )

        if data_type:
            query = query.filter(DataSubmissionModel.data_type == data_type)

        if min_quality is not None:
            query = query.filter(DataSubmissionModel.quality_score >= min_quality)

        if tier:
            query = query.filter(DataSubmissionModel.tier == tier)

        # Get results with pagination
        submissions = (
            query.order_by(DataSubmissionModel.submitted_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
        total_count = query.count()

        # Format response
        result = []
        for submission in submissions:
            result.append(
                {
                    "id": submission.id,
                    "submitter_address": submission.submitter_address,
                    "data_hash": submission.data_hash,
                    "data_type": submission.data_type,
                    "data_size": submission.data_size,
                    "filename": submission.filename,
                    "ipfs_cid": submission.ipfs_cid,
                    "quality_score": submission.quality_score,
                    "clawd_reward": submission.clawd_reward,
                    "tier": submission.tier,
                    "validated": submission.validated,
                    "validator_address": submission.validator_address,
                    "submitted_at": submission.submitted_at.isoformat(),
                    "validated_at": (
                        submission.validated_at.isoformat()
                        if submission.validated_at
                        else None
                    ),
                    "metadata": (
                        json.loads(submission.metadata) if submission.metadata else {}
                    ),
                    "quality_metrics": (
                        json.loads(submission.quality_metrics)
                        if submission.quality_metrics
                        else {}
                    ),
                }
            )

        return jsonify(
            {
                "submissions": result,
                "total_count": total_count,
                "limit": limit,
                "offset": offset,
            }
        )

    except Exception as e:
        current_app.logger.error(f"Error fetching submissions: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@data_bp.route("/submissions/<int:submission_id>", methods=["GET"])
def get_submission(submission_id):
    """Get a specific data submission by ID."""
    try:
        submission = DataSubmissionModel.query.get_or_404(submission_id)

        return jsonify(
            {
                "id": submission.id,
                "submitter_address": submission.submitter_address,
                "data_hash": submission.data_hash,
                "data_type": submission.data_type,
                "data_size": submission.data_size,
                "filename": submission.filename,
                "ipfs_cid": submission.ipfs_cid,
                "quality_score": submission.quality_score,
                "clawd_reward": submission.clawd_reward,
                "tier": submission.tier,
                "validated": submission.validated,
                "validator_address": submission.validator_address,
                "submitted_at": submission.submitted_at.isoformat(),
                "validated_at": (
                    submission.validated_at.isoformat()
                    if submission.validated_at
                    else None
                ),
                "metadata": (
                    json.loads(submission.metadata) if submission.metadata else {}
                ),
                "quality_metrics": (
                    json.loads(submission.quality_metrics)
                    if submission.quality_metrics
                    else {}
                ),
            }
        )

    except Exception as e:
        current_app.logger.error(f"Error fetching submission {submission_id}: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@data_bp.route("/submissions/<int:submission_id>/validate", methods=["POST"])
def validate_submission(submission_id):
    """Validate a data submission (for validators)."""
    try:
        submission = DataSubmissionModel.query.get_or_404(submission_id)

        # Get validator information
        validator_address = request.json.get("validator_address")
        if not validator_address:
            return jsonify({"error": "Validator address required"}), 400

        # Check if already validated
        if submission.validated:
            return jsonify({"error": "Submission already validated"}), 400

        # Update validation status
        submission.validated = True
        submission.validator_address = validator_address
        submission.validated_at = datetime.utcnow()

        db.session.commit()

        return jsonify(
            {
                "success": True,
                "message": "Submission validated successfully",
                "submission_id": submission_id,
                "validator_address": validator_address,
                "validated_at": submission.validated_at.isoformat(),
            }
        )

    except Exception as e:
        current_app.logger.error(
            f"Error validating submission {submission_id}: {str(e)}"
        )
        return jsonify({"error": "Internal server error"}), 500


@data_bp.route("/quality-analysis", methods=["POST"])
def analyze_quality():
    """Analyze data quality without submitting to blockchain."""
    try:
        # Check if file is present
        if "file" in request.files:
            file = request.files["file"]
            if file.filename == "":
                return jsonify({"error": "No file selected"}), 400
            filename = secure_filename(file.filename)
            file_content = file.read()
        elif request.is_json:
            data = request.get_json()
            if "content" not in data:
                return jsonify({"error": "No content in JSON"}), 400
            content_str = data["content"]
            # Convert to bytes if it looks like a string to match typical file read
            if isinstance(content_str, str):
                file_content = content_str.encode("utf-8")
            else:
                file_content = str(content_str).encode("utf-8")
            filename = data.get("filename", "api_submission.txt")
        else:
            return jsonify({"error": "No file or JSON content provided"}), 400

        # Process the submission (analysis only)
        service = get_data_service()
        result = service.process_data_submission(file_content, filename)

        # Update global state if this is from our real-time scanner
        # Check metadata from request if available or infer from filename
        is_realtime = "live_market_scan" in filename or (
            request.is_json
            and request.get_json().get("metadata", {}).get("source")
            == "birdeye_websocket"
        )

        if is_realtime:
            global latest_market_report
            latest_market_report["content"] = (
                file_content.decode("utf-8")
                if isinstance(file_content, bytes)
                else str(file_content)
            )
            latest_market_report["timestamp"] = datetime.utcnow().isoformat()
            latest_market_report["metrics"] = {
                "overall_score": result.quality_metrics.overall_score,
                "relevance": result.quality_metrics.relevance,
                "timeliness": result.quality_metrics.timeliness,
            }
            latest_market_report["recommendations"] = generate_quality_recommendations(
                result.quality_metrics
            )

        return jsonify(
            {
                "data_type": result.data_type.value,
                "data_size": result.data_size,
                "quality_metrics": {
                    "completeness": result.quality_metrics.completeness,
                    "accuracy": result.quality_metrics.accuracy,
                    "uniqueness": result.quality_metrics.uniqueness,
                    "richness": result.quality_metrics.richness,
                    "relevance": result.quality_metrics.relevance,
                    "timeliness": result.quality_metrics.timeliness,
                    "structure": result.quality_metrics.structure,
                    "metadata_quality": result.quality_metrics.metadata_quality,
                    "overall_score": result.quality_metrics.overall_score,
                },
                "estimated_reward": result.clawd_reward,
                "tier": result.tier,
                "recommendations": generate_quality_recommendations(
                    result.quality_metrics
                ),
            }
        )

    except Exception as e:
        current_app.logger.error(f"Error analyzing data quality: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


@data_bp.route("/stats", methods=["GET"])
def get_stats():
    """Get platform statistics."""
    try:
        total_submissions = DataSubmissionModel.query.count()
        validated_submissions = DataSubmissionModel.query.filter(
            DataSubmissionModel.validated == True
        ).count()
        total_rewards = (
            db.session.query(db.func.sum(DataSubmissionModel.clawd_reward)).scalar() or 0
        )

        # Get submissions by tier
        tier_stats = (
            db.session.query(
                DataSubmissionModel.tier, db.func.count(DataSubmissionModel.id)
            )
            .group_by(DataSubmissionModel.tier)
            .all()
        )

        # Get submissions by data type
        type_stats = (
            db.session.query(
                DataSubmissionModel.data_type, db.func.count(DataSubmissionModel.id)
            )
            .group_by(DataSubmissionModel.data_type)
            .all()
        )

        # Average quality score
        avg_quality = (
            db.session.query(db.func.avg(DataSubmissionModel.quality_score)).scalar()
            or 0
        )

        return jsonify(
            {
                "total_submissions": total_submissions,
                "validated_submissions": validated_submissions,
                "validation_rate": (
                    (validated_submissions / total_submissions * 100)
                    if total_submissions > 0
                    else 0
                ),
                "total_rewards_distributed": total_rewards,
                "average_quality_score": round(avg_quality, 2),
                "tier_distribution": dict(tier_stats),
                "type_distribution": dict(type_stats),
            }
        )

    except Exception as e:
        current_app.logger.error(f"Error fetching stats: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500


def generate_quality_recommendations(quality_metrics):
    """Generate recommendations for improving data quality."""
    recommendations = []

    if quality_metrics.completeness < 70:
        recommendations.append(
            "Consider adding more comprehensive data or filling in missing fields"
        )

    if quality_metrics.accuracy < 80:
        recommendations.append("Review data for errors and inconsistencies")

    if quality_metrics.uniqueness < 60:
        recommendations.append(
            "Ensure your data provides unique insights not already available"
        )

    if quality_metrics.richness < 70:
        recommendations.append("Add more detailed metadata and contextual information")

    if quality_metrics.relevance < 80:
        recommendations.append("Focus on Solana-specific data and use cases")

    if quality_metrics.structure < 90:
        recommendations.append(
            "Improve data formatting and structure (use JSON or CSV for structured data)"
        )

    if not recommendations:
        recommendations.append(
            "Excellent data quality! Your submission meets all standards."
        )

    return recommendations

import os
import hashlib
import json
import tempfile
from typing import Dict, Any, List, Optional, Tuple
from dataclasses import dataclass
from enum import Enum
import requests
import PyPDF2
import csv
import io
from datetime import datetime


class DataType(Enum):
    TEXT = "text"
    IMAGE = "image"
    AUDIO = "audio"
    VIDEO = "video"
    TRADING_DATA = "trading_data"
    SOLANA_TRANSACTIONS = "solana_transactions"
    NFT_METADATA = "nft_metadata"
    DEFI_DATA = "defi_data"
    PDF = "pdf"
    JSON = "json"
    CSV = "csv"


@dataclass
class QualityMetrics:
    completeness: float  # 0-100
    accuracy: float  # 0-100
    uniqueness: float  # 0-100
    richness: float  # 0-100
    relevance: float  # 0-100
    timeliness: float  # 0-100
    structure: float  # 0-100
    metadata_quality: float  # 0-100
    overall_score: float  # 0-100


@dataclass
class DataSubmissionResult:
    data_hash: str
    data_type: DataType
    data_size: int
    quality_metrics: QualityMetrics
    metadata: Dict[str, Any]
    ipfs_cid: Optional[str] = None
    clawd_reward: int = 0
    tier: str = "Bronze"


class DataSubmissionService:
    def __init__(self, openai_api_key: str, helius_api_key: str):
        self.openai_api_key = openai_api_key
        self.helius_api_key = helius_api_key
        self.supported_formats = {
            ".txt": DataType.TEXT,
            ".pdf": DataType.PDF,
            ".json": DataType.JSON,
            ".csv": DataType.CSV,
            ".jpg": DataType.IMAGE,
            ".jpeg": DataType.IMAGE,
            ".png": DataType.IMAGE,
            ".mp3": DataType.AUDIO,
            ".wav": DataType.AUDIO,
            ".mp4": DataType.VIDEO,
            ".mov": DataType.VIDEO,
        }

    def calculate_file_hash(self, file_content: bytes) -> str:
        """Calculate SHA-256 hash of file content."""
        return hashlib.sha256(file_content).hexdigest()

    def detect_data_type(self, filename: str, content: bytes) -> DataType:
        """Detect data type based on file extension and content analysis."""
        file_ext = os.path.splitext(filename)[1].lower()

        if file_ext in self.supported_formats:
            return self.supported_formats[file_ext]

        # Try to detect based on content
        try:
            content_str = content.decode("utf-8")
            if self._is_json(content_str):
                return DataType.JSON
            elif self._is_csv(content_str):
                return DataType.CSV
            else:
                return DataType.TEXT
        except UnicodeDecodeError:
            return DataType.IMAGE  # Default for binary files

    def _is_json(self, content: str) -> bool:
        """Check if content is valid JSON."""
        try:
            json.loads(content)
            return True
        except json.JSONDecodeError:
            return False

    def _is_csv(self, content: str) -> bool:
        """Check if content is valid CSV."""
        try:
            csv.Sniffer().sniff(content[:1024])
            return True
        except csv.Error:
            return False

    def extract_text_from_pdf(self, pdf_content: bytes) -> str:
        """Extract text content from PDF."""
        try:
            pdf_file = io.BytesIO(pdf_content)
            pdf_reader = PyPDF2.PdfReader(pdf_file)
            text = ""
            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"
            return text
        except Exception as e:
            print(f"Error extracting PDF text: {e}")
            return ""

    def analyze_content_quality(
        self, content: str, data_type: DataType
    ) -> QualityMetrics:
        """Analyze content quality using various metrics."""

        # Basic metrics
        completeness = self._assess_completeness(content, data_type)
        accuracy = self._assess_accuracy(content, data_type)
        uniqueness = self._assess_uniqueness(content)
        richness = self._assess_richness(content, data_type)
        relevance = self._assess_solana_relevance(content)
        timeliness = self._assess_timeliness(content)
        structure = self._assess_structure(content, data_type)
        metadata_quality = self._assess_metadata_quality(content, data_type)

        # Calculate weighted overall score
        weights = {
            "completeness": 0.25,
            "accuracy": 0.25,
            "uniqueness": 0.20,
            "richness": 0.15,
            "relevance": 0.10,
            "timeliness": 0.03,
            "structure": 0.01,
            "metadata_quality": 0.01,
        }

        overall_score = (
            completeness * weights["completeness"]
            + accuracy * weights["accuracy"]
            + uniqueness * weights["uniqueness"]
            + richness * weights["richness"]
            + relevance * weights["relevance"]
            + timeliness * weights["timeliness"]
            + structure * weights["structure"]
            + metadata_quality * weights["metadata_quality"]
        )

        return QualityMetrics(
            completeness=completeness,
            accuracy=accuracy,
            uniqueness=uniqueness,
            richness=richness,
            relevance=relevance,
            timeliness=timeliness,
            structure=structure,
            metadata_quality=metadata_quality,
            overall_score=overall_score,
        )

    def _assess_completeness(self, content: str, data_type: DataType) -> float:
        """Assess data completeness based on content length and structure."""
        if not content or len(content.strip()) == 0:
            return 0.0

        # Base score based on content length
        length_score = min(len(content) / 1000, 1.0) * 70  # Up to 70 points for length

        # Additional points for structured data
        structure_bonus = 0
        if data_type == DataType.JSON:
            try:
                data = json.loads(content)
                if isinstance(data, dict) and len(data) > 0:
                    structure_bonus = 20
                elif isinstance(data, list) and len(data) > 0:
                    structure_bonus = 15
            except:
                pass
        elif data_type == DataType.CSV:
            lines = content.split("\n")
            if len(lines) > 1:  # Header + data
                structure_bonus = 20

        return min(length_score + structure_bonus, 100.0)

    def _assess_accuracy(self, content: str, data_type: DataType) -> float:
        """Assess data accuracy through validation checks."""
        accuracy_score = 80.0  # Base accuracy score

        if data_type == DataType.JSON:
            try:
                json.loads(content)
                accuracy_score += 10
            except json.JSONDecodeError:
                accuracy_score -= 30

        elif data_type == DataType.CSV:
            try:
                lines = content.split("\n")
                if len(lines) > 1:
                    reader = csv.reader(lines)
                    rows = list(reader)
                    if len(rows) > 1:
                        accuracy_score += 10
            except:
                accuracy_score -= 20

        # Check for common data quality issues
        if content.count("null") > len(content) * 0.1:  # Too many nulls
            accuracy_score -= 15

        if content.count("N/A") > len(content) * 0.05:  # Too many N/As
            accuracy_score -= 10

        return max(min(accuracy_score, 100.0), 0.0)

    def _assess_uniqueness(self, content: str) -> float:
        """Assess content uniqueness (simplified implementation)."""
        # This is a simplified implementation
        # In production, you'd compare against a database of existing content

        unique_words = len(set(content.lower().split()))
        total_words = len(content.split())

        if total_words == 0:
            return 0.0

        uniqueness_ratio = unique_words / total_words
        return min(uniqueness_ratio * 100, 100.0)

    def _assess_richness(self, content: str, data_type: DataType) -> float:
        """Assess data richness based on information density."""
        richness_score = 50.0  # Base score

        # Check for various data elements
        if data_type == DataType.JSON:
            try:
                data = json.loads(content)
                if isinstance(data, dict):
                    richness_score += min(len(data.keys()) * 2, 30)
                elif isinstance(data, list) and len(data) > 0:
                    if isinstance(data[0], dict):
                        richness_score += min(len(data[0].keys()) * 2, 30)
            except:
                pass

        # Check for timestamps, addresses, amounts (Solana-specific)
        solana_indicators = [
            "timestamp",
            "signature",
            "pubkey",
            "lamports",
            "sol",
            "token",
            "mint",
            "account",
            "instruction",
            "program",
        ]

        for indicator in solana_indicators:
            if indicator.lower() in content.lower():
                richness_score += 3

        return min(richness_score, 100.0)

    def _assess_solana_relevance(self, content: str) -> float:
        """Assess relevance to Solana ecosystem."""
        solana_keywords = [
            "solana",
            "sol",
            "spl",
            "token",
            "mint",
            "pubkey",
            "signature",
            "lamports",
            "program",
            "instruction",
            "account",
            "transaction",
            "block",
            "slot",
            "epoch",
            "validator",
            "stake",
            "vote",
            "jupiter",
            "raydium",
            "serum",
            "phantom",
            "solflare",
            "metaplex",
            "anchor",
            "rust",
            "borsh",
        ]

        content_lower = content.lower()
        matches = sum(1 for keyword in solana_keywords if keyword in content_lower)

        relevance_score = min(matches * 5, 100.0)
        return relevance_score

    def _assess_timeliness(self, content: str) -> float:
        """Assess data timeliness based on timestamps."""
        # Look for timestamp patterns
        import re

        # Common timestamp patterns
        timestamp_patterns = [
            r"\d{4}-\d{2}-\d{2}",  # YYYY-MM-DD
            r"\d{10}",  # Unix timestamp
            r"\d{13}",  # Unix timestamp (milliseconds)
        ]

        current_time = datetime.now()
        timeliness_score = 70.0  # Default score

        for pattern in timestamp_patterns:
            matches = re.findall(pattern, content)
            if matches:
                timeliness_score = 90.0  # Bonus for having timestamps
                break

        return timeliness_score

    def _assess_structure(self, content: str, data_type: DataType) -> float:
        """Assess data structure quality."""
        if data_type == DataType.JSON:
            try:
                json.loads(content)
                return 100.0
            except:
                return 20.0

        elif data_type == DataType.CSV:
            try:
                lines = content.split("\n")
                if len(lines) > 1:
                    return 100.0
                else:
                    return 50.0
            except:
                return 20.0

        return 80.0  # Default for other types

    def _assess_metadata_quality(self, content: str, data_type: DataType) -> float:
        """Assess quality of metadata in the content."""
        metadata_indicators = [
            "description",
            "name",
            "title",
            "author",
            "created",
            "modified",
            "version",
            "type",
            "format",
            "source",
        ]

        content_lower = content.lower()
        metadata_count = sum(
            1 for indicator in metadata_indicators if indicator in content_lower
        )

        return min(metadata_count * 10, 100.0)

    def calculate_clawd_reward(
        self, quality_metrics: QualityMetrics, data_size: int
    ) -> Tuple[int, str]:
        """Calculate $CLAD token reward based on quality metrics and data size."""
        base_reward = 100  # Base reward in $CLAD tokens

        # Quality multiplier based on overall score
        if quality_metrics.overall_score >= 90:
            multiplier = 5.0
            tier = "Diamond"
        elif quality_metrics.overall_score >= 80:
            multiplier = 4.0
            tier = "Gold"
        elif quality_metrics.overall_score >= 70:
            multiplier = 3.0
            tier = "Silver"
        elif quality_metrics.overall_score >= 60:
            multiplier = 2.0
            tier = "Bronze"
        else:
            multiplier = 1.0
            tier = "Basic"

        # Size bonus (up to 2x for larger datasets)
        size_multiplier = min(1 + (data_size / 1000000), 2.0)  # 1MB = 1x, 2MB+ = 2x

        total_reward = int(base_reward * multiplier * size_multiplier)

        return total_reward, tier

    def upload_to_ipfs(self, content: bytes, filename: str) -> Optional[str]:
        """Upload content to IPFS (placeholder implementation)."""
        # This would integrate with a real IPFS service like Pinata
        # For now, return a mock CID
        content_hash = self.calculate_file_hash(content)
        mock_cid = f"Qm{content_hash[:44]}"  # Mock IPFS CID format
        return mock_cid

    def process_data_submission(
        self, file_content: bytes, filename: str, metadata: Dict[str, Any] = None
    ) -> DataSubmissionResult:
        """Process a complete data submission."""

        # Calculate hash
        data_hash = self.calculate_file_hash(file_content)

        # Detect data type
        data_type = self.detect_data_type(filename, file_content)

        # Extract text content for analysis
        if data_type == DataType.PDF:
            content_text = self.extract_text_from_pdf(file_content)
        else:
            try:
                content_text = file_content.decode("utf-8")
            except UnicodeDecodeError:
                content_text = str(file_content)  # Fallback for binary files

        # Analyze quality
        quality_metrics = self.analyze_content_quality(content_text, data_type)

        # Calculate reward
        clawd_reward, tier = self.calculate_clawd_reward(
            quality_metrics, len(file_content)
        )

        # Upload to IPFS
        ipfs_cid = self.upload_to_ipfs(file_content, filename)

        # Prepare metadata
        submission_metadata = {
            "filename": filename,
            "upload_time": datetime.now().isoformat(),
            "file_size": len(file_content),
            "content_preview": content_text[:500] if content_text else "",
            **(metadata or {}),
        }

        return DataSubmissionResult(
            data_hash=data_hash,
            data_type=data_type,
            data_size=len(file_content),
            quality_metrics=quality_metrics,
            metadata=submission_metadata,
            ipfs_cid=ipfs_cid,
            clawd_reward=clawd_reward,
            tier=tier,
        )

    def validate_submission(self, submission: DataSubmissionResult) -> List[str]:
        """Validate a data submission and return any issues."""
        issues = []

        if submission.data_size == 0:
            issues.append("File is empty")

        if submission.data_size > 100 * 1024 * 1024:  # 100MB limit
            issues.append("File size exceeds 100MB limit")

        if submission.quality_metrics.overall_score < 30:
            issues.append("Data quality is too low (minimum 30% required)")

        if not submission.data_hash:
            issues.append("Failed to calculate data hash")

        return issues


from src.models.user import db


class DataSubmissionModel(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    filename = db.Column(db.String(255), nullable=False)
    data_hash = db.Column(db.String(64), nullable=False)
    data_type = db.Column(db.String(50), nullable=False)
    ipfs_cid = db.Column(db.String(100))
    submitter = db.Column(db.String(50))  # Wallet address
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    quality_score = db.Column(db.Float)
    clawd_reward = db.Column(db.Integer)
    status = db.Column(db.String(20), default="pending")


class ValidatorModel(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100))
    address = db.Column(db.String(50), unique=True)
    reputation_score = db.Column(db.Float, default=0.0)
    total_validations = db.Column(db.Integer, default=0)


class ModelRegistryModel(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    version = db.Column(db.String(20))
    provider = db.Column(db.String(50))
    base_url = db.Column(db.String(255))
    api_key = db.Column(db.String(255))
    description = db.Column(db.Text)


class InferenceRequestModel(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    request_id = db.Column(db.String(64), unique=True)
    model_id = db.Column(db.Integer, db.ForeignKey("model_registry_model.id"))
    input_data = db.Column(db.Text)
    output_data = db.Column(db.Text)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(20))
    cost = db.Column(db.Float)

import os
import sys
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# DON'T CHANGE THIS !!!
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from src.models.user import db
from src.models.data_submission import (
    DataSubmissionModel,
    ValidatorModel,
    ModelRegistryModel,
    InferenceRequestModel,
)
from src.routes.user import user_bp
from src.routes.data import data_bp
from src.routes.ai_inference import ai_bp
from src.routes.wallet_analysis import wallet_analysis_bp
from src.routes.dna import dna_bp
from src.routes.nemo_clawd import nemo_bp
from src.routes.openrouter_routes import or_bp

app = Flask(__name__, static_folder=os.path.join(os.path.dirname(__file__), "static"))
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "asdf#FGSgvasgf$5$WGT")

# Enable CORS
CORS(
    app,
    origins=os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://localhost:5173"
    ).split(","),
)

# Register blueprints
app.register_blueprint(user_bp, url_prefix="/api/user")
app.register_blueprint(data_bp, url_prefix="/api/data")
app.register_blueprint(ai_bp, url_prefix="/api/ai")
app.register_blueprint(wallet_analysis_bp, url_prefix="/api/wallet")
app.register_blueprint(
    dna_bp, url_prefix="/api"
)  # Route is /api/generate-dna per user spec
app.register_blueprint(nemo_bp)  # Nemo Clawd at /api/nemo-clawd/*
app.register_blueprint(or_bp)   # OpenRouter at /api/openrouter/*

# Database — use PostgreSQL on Render, SQLite locally
DATABASE_URL = os.getenv("DATABASE_URL", "")
if DATABASE_URL and DATABASE_URL.startswith("postgres"):
    app.config["SQLALCHEMY_DATABASE_URI"] = DATABASE_URL
else:
    database_dir = os.path.join(os.path.dirname(__file__), "database")
    os.makedirs(database_dir, exist_ok=True)
    app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{os.path.join(database_dir, 'app.db')}"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
db.init_app(app)
with app.app_context():
    db.create_all()


@app.get("/api/health")
def health():
    """Process liveness only; does not assert downstream readiness."""
    return jsonify({"status": "ok", "service": "onchainai", "scope": "liveness"})


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve(path):
    static_folder_path = app.static_folder
    if static_folder_path is None:
        return "Static folder not configured", 404

    if path != "" and os.path.exists(os.path.join(static_folder_path, path)):
        return send_from_directory(static_folder_path, path)
    else:
        index_path = os.path.join(static_folder_path, "index.html")
        if os.path.exists(index_path):
            return send_from_directory(static_folder_path, "index.html")
        else:
            return "index.html not found", 404


if __name__ == "__main__":
    debug_mode = os.getenv("FLASK_DEBUG", "False").lower() == "true"
    app.run(debug=debug_mode, host="0.0.0.0", port=int(os.getenv("PORT", 5001)))

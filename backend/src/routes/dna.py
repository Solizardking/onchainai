import os
import requests
import hashlib
import re
import random
from flask import Blueprint, request, jsonify

dna_bp = Blueprint("dna", __name__)

NVIDIA_API_KEY = os.getenv("NVIDIA_API_KEY")
NV_URL = "https://health.api.nvidia.com/v1/biology/arc/evo2-40b/generate"


def _is_nvidia_key_real():
    """Check if a real NVIDIA API key is configured (not a placeholder)."""
    return bool(NVIDIA_API_KEY) and "placeholder" not in NVIDIA_API_KEY and NVIDIA_API_KEY != "dummy_key_if_none"


def _generate_simulated_sequence(seed: str, length: int = 150) -> str:
    """Generate a simulated DNA sequence expanding on the seed for dev/demo mode."""
    bases = ["A", "T", "G", "C"]
    clean_seed = "".join(c for c in seed.upper() if c in "ATGC")
    if not clean_seed:
        clean_seed = "ATGC"
    sequence = clean_seed
    while len(sequence) < length:
        if random.random() < 0.3:
            sequence += random.choice(bases)
        else:
            idx = len(sequence) % len(clean_seed)
            sequence += clean_seed[idx]
    return sequence[:length]


def _analyze_sequence(generated_sequence: str) -> dict:
    """Perform programmatic biological analysis on a DNA sequence."""
    dna_hash = hashlib.sha256(generated_sequence.encode()).hexdigest()
    seq_upper = generated_sequence.upper()
    total_len = len(seq_upper)

    # GC Content
    gc_count = seq_upper.count("G") + seq_upper.count("C")
    gc_content = round((gc_count / total_len) * 100, 2) if total_len > 0 else 0

    # CRISPR Potential (Simplified PAM detection for SP Cas9: NGG)
    pam_hits = len(re.findall(r"[ATGC]GG", seq_upper))
    crispr_potential = "High" if pam_hits > 10 else "Medium" if pam_hits > 2 else "Low"

    # Promoter Strength (Simplified TATA-box search)
    tata_boxes = len(re.findall(r"TATA[AT]A[AT]", seq_upper))
    promoter_strength = f"{min(tata_boxes * 25, 100)}%"

    # Utility Score
    codons = [seq_upper[i: i + 3] for i in range(0, (total_len // 3) * 3, 3)]
    unique_codons = len(set(codons))
    utility_score = int((gc_content * 5) + (unique_codons * 10))

    return {
        "hash": dna_hash,
        "gc_content": gc_content,
        "crispr_potential": crispr_potential,
        "promoter_strength": promoter_strength,
        "utility_score": utility_score,
        "description": (
            f"Sequence generation successful. "
            f"Detected {pam_hits} potential CRISPR PAM sites and {tata_boxes} probable TATA-box motifs. "
            f"GC concentration stability: {gc_content}%."
        ),
    }


@dna_bp.route("/generate-dna", methods=["POST"])
def generate_dna():
    try:
        data = request.json or {}
        seed_sequence = data.get("sequence", "ATGC")

        # --- Step 1: Generate DNA sequence ---
        if _is_nvidia_key_real():
            # Use real NVIDIA Evo2-40b API
            try:
                headers = {
                    "Authorization": f"Bearer {NVIDIA_API_KEY}",
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "nvcf-poll-seconds": "300",
                }
                payload = {
                    "sequence": seed_sequence,
                    "num_tokens": 150,
                    "temperature": 0.7,
                    "top_k": 3,
                    "top_p": 1,
                    "enable_sampled_probs": True,
                }
                response = requests.post(NV_URL, headers=headers, json=payload, timeout=300)
                if response.status_code == 200:
                    gen_data = response.json()
                    generated_sequence = gen_data.get("sequence", "")
                    if not generated_sequence and "results" in gen_data:
                        generated_sequence = gen_data["results"][0].get("sequence", "")
                    if not generated_sequence:
                        raise Exception("No sequence returned by NVIDIA model")
                    model_name = "evo2-40b (NVIDIA NGC Live)"
                else:
                    raise Exception(f"NVIDIA API returned {response.status_code}")
            except Exception as e:
                # Fall back to simulated generation on API failure
                print(f"NVIDIA API failed ({e}), falling back to simulation mode")
                generated_sequence = _generate_simulated_sequence(seed_sequence)
                model_name = "evo2-40b (Simulated Fallback)"
        else:
            # Dev/demo mode: use simulated generation
            generated_sequence = _generate_simulated_sequence(seed_sequence)
            model_name = "evo2-40b (Simulated Fallback)"


        # --- Step 2: Programmatic Analysis ---
        analysis = _analyze_sequence(generated_sequence)

        return jsonify(
            {
                "sequence": generated_sequence,
                "hash": analysis["hash"],
                "utility_score": analysis["utility_score"],
                "analysis": {
                    "gc_content": analysis["gc_content"],
                    "crispr_potential": analysis["crispr_potential"],
                    "promoter_strength": analysis["promoter_strength"],
                    "description": analysis["description"],
                },
                "model": model_name,
            }
        )

    except Exception as e:
        return jsonify({"error": str(e)}), 500
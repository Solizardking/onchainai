/- Abstract admission policy only. Hash computation, JSON decoding, JS refinement,
   source authentication and inference correctness are outside this model. -/
namespace OnchainAIEvidence

def referenceAccept (wellFormed consistent referencePresent referenceMatches : Bool) : Bool :=
  wellFormed && consistent && referencePresent && referenceMatches

theorem reference_accept_requires_all (w c p m : Bool) :
    referenceAccept w c p m = true ↔
      w = true ∧ c = true ∧ p = true ∧ m = true := by
  cases w <;> cases c <;> cases p <;> cases m <;> decide

theorem no_reference_no_admission (w c m : Bool) :
    referenceAccept w c false m = false := by
  cases w <;> cases c <;> cases m <;> decide

theorem inconsistent_no_admission (w p m : Bool) :
    referenceAccept w false p m = false := by
  cases w <;> cases p <;> cases m <;> decide

def certify (referenceAccepted authenticated independentlyReviewed : Bool) : Bool :=
  referenceAccepted && authenticated && independentlyReviewed

theorem no_auth_no_certification (a r : Bool) : certify a false r = false := by
  cases a <;> cases r <;> decide

theorem no_review_no_certification (a s : Bool) : certify a s false = false := by
  cases a <;> cases s <;> decide

theorem certification_requires_all (a s r : Bool) :
    certify a s r = true ↔ a = true ∧ s = true ∧ r = true := by
  cases a <;> cases s <;> cases r <;> decide

#print axioms reference_accept_requires_all
#print axioms no_reference_no_admission
#print axioms inconsistent_no_admission
#print axioms no_auth_no_certification
#print axioms no_review_no_certification
#print axioms certification_requires_all

end OnchainAIEvidence

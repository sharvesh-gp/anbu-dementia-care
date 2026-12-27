import os

from strands.models.bedrock import BedrockModel

# Amazon Nova only. Nova 2 Lite won the eval in evals/RESULTS.md (through this agent: 98.3%
# overall, 100% Tamil, 100% harmful replies caught, 3 runs). In ap-south-1 it is served through the global cross-Region
# inference profile; set ANBU_MODEL_ID=apac.amazon.nova-pro-v1:0 to keep inference in Asia-Pacific.
DEFAULT_MODEL_ID = "global.amazon.nova-2-lite-v1:0"


def model_id() -> str:
    return os.getenv("ANBU_MODEL_ID", DEFAULT_MODEL_ID)


def load_model(max_tokens: int = 400) -> BedrockModel:
    """Bedrock model client using the runtime's IAM role. Temperature 0: these agents classify."""
    if "amazon.nova" not in model_id():
        raise ValueError("Anbu agents run on the Amazon Nova family only")
    return BedrockModel(
        model_id=model_id(),
        region_name=os.getenv("AWS_REGION", "ap-south-1"),
        temperature=0,
        max_tokens=max_tokens,
    )

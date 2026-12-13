
from app.services.ai_processor import interpret_guest_request

message = "I might need something later. Can someone help?"

try:
    result = interpret_guest_request(message)

    print("\n--- GEMINI INTERPRETATION ---")
    print(result.model_dump_json(indent=2))

except Exception as error:
    print("\nGemini test failed:")
    print(error)

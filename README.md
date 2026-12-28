# SereneMind

SereneMind is an AI-powered mental-health journaling companion with a supportive speaking avatar, built as a university Final Year Project (UMT Lahore). Users keep a journal, chat with an empathetic avatar, and see emotion trends and weekly wellness reports.

> **Status: research prototype.** It is not a medical or clinical tool, it has not been validated for real users, and it is not production-ready. **Known safety limitation:** some indirect expressions of suicidal thinking are not detected by the crisis-routing logic yet. Do not deploy it to real users in its current state. If you or someone you know is in crisis, contact local emergency services or a crisis line.

## Architecture (as restored and verified on localhost)
| Component | Folder | Technology |
|---|---|---|
| Web app (UI + API routes) | `webapp/` | Next.js (App Router), React, MongoDB (Mongoose), JWT cookie auth |
| Chat / avatar service | `core/services/avatar-service/` | FastAPI, SQLite, Ollama (Llama 3, Mistral fallback), Pinecone (multilingual-e5-large embeddings), text-to-speech |
| Emotion / crisis analysis service | `core/services/ai-service/` | FastAPI, scikit-learn model (TF-IDF + logistic regression) |
| ML code | `core/ml/` | training, evaluation and dataset scripts (datasets and trained model are **not** included yet) |
| Run scripts | `tools/` | start scripts for the AI service container, avatar service and web app (currently contain local Windows paths) |

Ports on localhost: web app 3000, avatar service 8001, AI service 8000, Ollama 11434.

## Requirements
Node.js 22, Python 3.11, [Ollama](https://ollama.com) with `llama3` and `mistral`, a MongoDB database, a Pinecone index (dense, 1024 dimensions, cosine) and Docker (for the isolated AI-service container).

## Configuration
Copy the `.env.example` files (`webapp/.env.example`, `core/services/avatar-service/.env.example`) to `.env.local` / `.env` and fill in your own values. Never commit real credentials. The JWT secret and the internal provisioning secret must be identical in the web app and the avatar service.

## Not yet included
Trained model file and training datasets (publication rights being confirmed), full setup guide, and corrected Docker Compose. These will be added in later commits.

## License
The web app folder carries an MIT license file. A license for the whole repository has not been chosen yet.

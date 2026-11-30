# ET0745 Cloud Native Applications — Lab 2 Cheatsheet
**Lab 2: Building REST APIs, Security and Configuration (`product-service`)**

Quick-reference cheatsheet for setting up `product-service`, managing ports and `.env` secrets, validating and securing REST endpoints, pushing to GitHub, and answering Lab 2 theory questions.

---

## 1. Environment, Setup & Git Commands

| Command | Purpose / What It Does |
| :--- | :--- |
| `mkdir product-service && cd product-service` | Creates a separate directory for `product-service` (polyrepo-style isolation) and enters it. |
| `npm init -y` | Initializes a Node.js project and generates a default `package.json` (`-y` skips interactive prompts). |
| `npm install express dotenv` | Installs **Express** (web/API framework) and **dotenv** (loads `.env` variables into `process.env`) and logs them in `package.json`. |
| `code .` | Opens the current project directory in VS Code. |
| `node app.js` | Starts the Node.js runtime and executes the `product-service` entry point (`app.js`). |
| `git --version` | Checks whether Git is installed and displays the installed version. |
| `sudo apt update` | Refreshes the local Ubuntu/Debian package index before installing software. |
| `sudo apt install git -y` | Installs Git non-interactively (`-y`) on Ubuntu/Debian. |
| `git config --global user.name "Your Name"` | Configures the author name attached to your Git commits globally. |
| `git config --global user.email "your.email@example.com"` | Configures the author email attached to your Git commits globally. |
| `git init` | Initializes a new local Git repository in the current folder. |
| `git add .` | Stages all changes (respecting `.gitignore`) for the next commit. |
| `git commit -m "Initial commit for Product Service"` | Saves a snapshot ("commit") of staged changes to local Git history with a message. |
| `sudo apt install gh` | Installs the GitHub CLI (`gh`) tool. |
| `gh auth login` | Authenticates your local CLI session with your GitHub account. |
| `git remote add origin https://github.com/YOUR_USERNAME/product-service.git` | Adds the remote GitHub repository URL under the name `origin`. |
| `git push -u origin master` | Pushes local commits to the remote `master` branch (or `main` if using `main`) and sets upstream tracking. |

---

## 2. Externalizing Configuration & Version Control

Never hardcode ports, API keys, or secrets in source code; inject them via environment variables and exclude `.env` and `node_modules/` from Git.

### `.env`
```env
PORT=3001
SERVICE_NAME=product-service-v1
API_SECRET=my-secret-key-123
```

### `.gitignore`
```gitignore
node_modules/
.env
```

---

## 3. Testing Endpoints with `curl`

| Command / Flag | Purpose / What It Does |
| :--- | :--- |
| `curl http://localhost:3001/api/products` | Sends a `GET` request to list all products in the in-memory catalog. |
| `curl http://localhost:3001/api/products/99` | Sends a `GET` request for a non-existent product ID (`99`), returning `404 Not Found`. |
| `-X POST` | Explicitly sets the HTTP request method to `POST` (default in `curl` is `GET`). |
| `-H "Content-Type: application/json"` | Adds a request header telling Express to parse the payload as JSON (`express.json()`). |
| `-H "x-api-key: my-secret-key-123"` | Sends the API key header checked by `checkApiKey` middleware (`403 Forbidden` if missing/invalid). |
| `-d '{...}'` | Attaches the JSON data payload in the HTTP request body. |

```bash
# 1. List All Products (GET)
curl http://localhost:3001/api/products

# 2. Fetch Single Product — Missing ID (404 Not Found)
curl http://localhost:3001/api/products/99

# 3. Create Product — Valid Payload Without API Key (403 Forbidden)
curl -X POST http://localhost:3001/api/products \
  -H "Content-Type: application/json" \
  -d '{"name": "Wireless Mouse", "price": 25.50}'

# 4. Create Product — Missing Required Price (400 Bad Request)
curl -X POST http://localhost:3001/api/products \
  -H "Content-Type: application/json" \
  -H "x-api-key: my-secret-key-123" \
  -d '{"name": "Broken Item"}'

# 5. Create Product — Valid Payload With API Key (201 Created)
curl -X POST http://localhost:3001/api/products \
  -H "Content-Type: application/json" \
  -H "x-api-key: my-secret-key-123" \
  -d '{"name": "Secured Item", "price": 100}'
```

---

## 4. Key Concepts & Status Codes

| Concept / Status | What It Means in This Lab |
| :--- | :--- |
| `dotenv.config()` | Loads `.env` variables into `process.env` at startup (12-Factor: **Config**). |
| `process.env.PORT \|\| 3001` | Uses `PORT=3001` from `.env` so `product-service` runs alongside `user-service` (`3000`) locally without port conflicts. |
| `app.use(express.json())` | Built-in middleware that parses incoming JSON request bodies into `req.body`. |
| `checkApiKey` Middleware | Route-level middleware guarding `POST /api/products` by checking `req.headers['x-api-key']` against `process.env.API_SECRET`. |
| In-memory `products` Array | Acts as a mock database of product objects (resets on restart; stateless process). |
| `201 Created` | Returned when `POST /api/products` passes validation and creates a new product resource. |
| `400 Bad Request` | Returned when required fields (`name`, `price`) are missing or `price` is not a positive number. |
| `403 Forbidden` | Returned when `x-api-key` is missing or does not match `process.env.API_SECRET`. |
| `404 Not Found` | Returned when `GET /api/products/:id` cannot find a product matching the requested ID. |

---

## 5. Exam Theory Checkpoints (Q1–Q2)

| Question | Answer |
| :--- | :--- |
| Q1. Why is it critical to use different ports for different services during local development, but (as we will see later) less critical when deploying to Kubernetes containers? | **Local VM vs. Kubernetes networking:** On a single VM/host during local development, services share the same network namespace/IP, so binding two processes to the same port causes a port conflict (`EADDRINUSE`). In Kubernetes, each Pod gets its own IP address and containers run in isolated network namespaces, so multiple services can listen on the same container port (e.g., `3000` or `8080`) and be routed/exposed via Kubernetes Services and Ingress without host-port collisions. |
| Q2. Why do we return HTTP 400 (Bad Request) for validation errors instead of HTTP 500 (Internal Server Error)? | **Client error vs. server failure:** Validation errors (missing fields, invalid types, non-positive price) happen because the **client** sent invalid input (`4xx` client error -> `400 Bad Request`). `500 Internal Server Error` indicates an unexpected **server/code/infrastructure fault** (`5xx`), and returning `400` tells the client to fix its request rather than treating bad input as a server crash. |
````[cite: 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]
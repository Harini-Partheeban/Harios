# Harios AI - Technical Documentation

## Table of Contents
1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Technical Workflow](#technical-workflow)
4. [Data Flow](#data-flow)
5. [Component Details](#component-details)
6. [API Endpoints](#api-endpoints)
7. [Prompt Engineering](#prompt-engineering)
8. [Error Handling](#error-handling)
9. [Performance Optimization](#performance-optimization)
10. [Security Considerations](#security-considerations)

---

## Overview

Harios is an intelligent AI assistant web application built with Flask that provides three core functions through a unified interface:

1. **Answer Questions** - Precise, factual responses to user queries
2. **Summarize Text** - Clear, concise summaries of provided text
3. **Generate Creative Content** - Original creative writing and content generation

The application leverages OpenRouter's API to access various AI models, with automatic fallback to ensure reliability.

### Key Features
- **Multi-function AI Assistant** - Three distinct AI capabilities in one interface
- **Model Fallback System** - Automatic switching between available free models
- **Real-time Feedback Loop** - User feedback collection for continuous improvement
- **Modern UI/UX** - Animated interface with smooth interactions
- **TypeWriter Effect** - Smooth response rendering for better user experience
- **Responsive Design** - Works seamlessly across different screen sizes

---

## System Architecture

### High-Level Architecture

```mermaid
graph TB
    A[User Browser] -->|HTTP Request| B[Flask Backend]
    B -->|API Call| C[OpenRouter API]
    C -->|Model Selection| D{Available Models}
    D -->|Primary| E[Configured Model]
    D -->|Fallback 1| F[openrouter/free]
    D -->|Fallback 2| G[deepseek/deepseek-r1:free]
    D -->|Fallback 3| H[qwen/qwen3-coder:free]
    D -->|Fallback 4| I[meta-llama/llama-3.2-3b-instruct:free]
    E -->|Response| B
    F -->|Response| B
    G -->|Response| B
    H -->|Response| B
    I -->|Response| B
    B -->|JSON Response| A
    A -->|Feedback| B
    B -->|Log Data| J[feedback_log.jsonl]
    
    style A fill:#e1f5ff
    style B fill:#fff4e1
    style C fill:#f3e5f5
    style J fill:#e8f5e9
```

### Component Architecture

```mermaid
graph LR
    subgraph Frontend
        A[HTML Template]
        B[CSS Styling]
        C[JavaScript Logic]
    end
    
    subgraph Backend
        D[Flask Application]
        E[API Routes]
        F[OpenRouter Client]
        G[Feedback Logger]
    end
    
    subgraph External Services
        H[OpenRouter API]
        I[AI Models]
    end
    
    A --> D
    B --> A
    C --> E
    D --> E
    E --> F
    F --> H
    H --> I
    E --> G
    C --> E
    
    style Frontend fill:#e3f2fd
    style Backend fill:#fff3e0
    style External_Services fill:#f3e5f5
```

---

## Technical Workflow

### User Request Processing Flow

```mermaid
sequenceDiagram
    participant U as User Browser
    participant F as Flask Backend
    participant O as OpenRouter API
    participant M as AI Model
    participant L as Feedback Log

    U->>F: POST /api/chat
    Note over U,F: {function, input}
    
    F->>F: Validate input
    F->>F: Select system prompt
    F->>F: Prepare API request
    
    loop Model Fallback
        F->>O: POST /chat/completions
        Note over F,O: Try current model
        alt Model Available
            O->>M: Forward request
            M->>O: Generate response
            O->>F: Return response (200)
            break
        else Model Unavailable
            O->>F: Error (404)
            F->>F: Try next model
        end
    end
    
    F->>F: Process response
    F->>U: JSON {reply, elapsed_ms}
    
    U->>U: Display with typeWriter effect
    
    U->>F: POST /api/feedback
    Note over U,F: {helpful: true/false}
    F->>L: Append to feedback_log.jsonl
    F->>U: {status: ok}
```

### Initialization Flow

```mermaid
flowchart TD
    A[Application Start] --> B[Load Environment Variables]
    B --> C[Initialize Flask App]
    C --> D[Configure OpenRouter Client]
    D --> E[Set Up Model Fallback List]
    E --> F[Define System Prompts]
    F --> G[Register API Routes]
    G --> H[Start Development Server]
    H --> I[Ready for Requests]
    
    style A fill:#4caf50,color:#fff
    style I fill:#2196f3,color:#fff
```

---

## Data Flow

### Request Data Structure

**Input Request (`POST /api/chat`):**
```json
{
  "function": "answer|summarize|creative",
  "input": "User's text input"
}
```

**Output Response:**
```json
{
  "request_id": "uuid-string",
  "function": "answer|summarize|creative",
  "reply": "AI-generated response",
  "elapsed_ms": 1234
}
```

**Error Response:**
```json
{
  "request_id": "uuid-string",
  "error": "Error message description"
}
```

### Feedback Data Structure

**Feedback Request (`POST /api/feedback`):**
```json
{
  "request_id": "uuid-string",
  "function": "answer|summarize|creative",
  "input": "Original user input",
  "reply": "AI response",
  "helpful": true|false
}
```

**Feedback Log Entry (JSONL format):**
```json
{
  "request_id": "uuid-string",
  "function": "answer",
  "input": "User question",
  "reply": "AI answer",
  "helpful": true,
  "timestamp": "2026-07-26T23:55:00.000Z"
}
```

---

## Component Details

### Frontend Components

#### HTML Template (`templates/index.html`)
- **Purpose**: Main user interface structure
- **Key Elements**:
  - Animated logo with floating effect
  - Tab-based function selector
  - Input textarea with example chips
  - Output display with typeWriter effect
  - Feedback buttons for user evaluation

#### CSS Styling (`static/style.css`)
- **Purpose**: Visual design and animations
- **Key Features**:
  - Gradient backgrounds and modern color scheme
  - CSS animations (logoFloat, fadeInUp, slideUp)
  - Responsive design with media queries
  - Interactive hover states and transitions
  - Custom cubic-bezier easing functions

#### JavaScript Logic (`static/script.js`)
- **Purpose**: Client-side interactivity and API communication
- **Key Functions**:
  - `renderFunction()`: Switches between AI functions
  - `runPrompt()`: Handles API requests with fallback
  - `typeWriter()`: Smooth text rendering effect
  - Debouncing for performance optimization
  - AbortController for request timeout handling

### Backend Components

#### Flask Application (`app.py`)
- **Purpose**: Server-side logic and API endpoints
- **Key Components**:
  - Environment configuration management
  - OpenRouter API integration
  - Model fallback system
  - Request/response handling
  - Feedback logging system

#### OpenRouter Client
- **Purpose**: Interface with AI model providers
- **Features**:
  - Automatic model selection
  - Fallback mechanism for reliability
  - Timeout handling
  - Error management

---

## API Endpoints

### 1. Root Endpoint
**GET `/`**
- **Purpose**: Serve the main application interface
- **Response**: Rendered HTML template
- **Authentication**: None required

### 2. Chat Endpoint
**POST `/api/chat`**
- **Purpose**: Process user requests and generate AI responses
- **Request Body**:
  ```json
  {
    "function": "answer|summarize|creative",
    "input": "user input text"
  }
  ```
- **Response**: JSON with AI response and metadata
- **Error Handling**: Returns appropriate error messages for invalid input or API failures

### 3. Feedback Endpoint
**POST `/api/feedback`**
- **Purpose**: Record user feedback on AI responses
- **Request Body**:
  ```json
  {
    "request_id": "uuid",
    "function": "answer|summarize|creative",
    "input": "original input",
    "reply": "ai response",
    "helpful": true|false
  }
  ```
- **Response**: `{"status": "ok"}`
- **Storage**: Appends to `feedback_log.jsonl` file

---

## Prompt Engineering

### System Prompts Design

Each AI function uses a specialized system prompt to ensure consistent, high-quality outputs:

#### Answer Questions Function
```
You are a precise, factual assistant. Answer the user's question directly
and concisely. If the question has a short factual answer, lead with it in
the first sentence, then add 1-3 sentences of useful context. If you are not
sure of something, say so plainly instead of guessing.
```

**Design Rationale**:
- Emphasizes precision and factual accuracy
- Structures responses for quick information retrieval
- Encourages honesty about uncertainty
- Balances brevity with context

#### Summarize Text Function
```
You are a summarization assistant. Given a block of text, produce a clear
summary that captures the main points and key facts, in your own words.
Default to 3-5 sentences unless the user specifies a different length.
Never simply copy long stretches of the original text verbatim.
```

**Design Rationale**:
- Focuses on original content generation
- Specifies default length for consistency
- Explicitly prohibits verbatim copying
- Emphasizes capturing key information

#### Generate Creative Content Function
```
You are a creative writing assistant. Write engaging, original content
(stories, poems, essays, ideas) based on the user's request. Match the tone,
length, and format implied by the request. Favor vivid, concrete detail over
generic phrasing.
```

**Design Rationale**:
- Encourages creativity and originality
- Promotes adaptation to user preferences
- Values specific, vivid descriptions
- Supports various creative formats

---

## Error Handling

### Error Categories

#### 1. Configuration Errors
- **Missing API Key**: Raised when `OPENROUTER_API_KEY` is not set
- **Invalid Model**: Handled by fallback system

#### 2. Input Validation Errors
- **Unknown Function**: Returned when invalid function is specified
- **Empty Input**: Returned when user provides no input text

#### 3. API Errors
- **Model Unavailable (404)**: Automatically handled by fallback system
- **Rate Limiting**: Handled by trying alternative models
- **Network Errors**: Caught and reported to user
- **Timeout**: Handled by AbortController (120s limit)

#### 4. Client-Side Errors
- **Network Connectivity**: Detected and displayed to user
- **Processing State**: Prevents duplicate requests

### Error Recovery Strategies

```mermaid
graph TD
    A[Error Detected] --> B{Error Type}
    B -->|Model Error| C[Try Next Model]
    B -->|Input Error| D[Show User Message]
    B -->|Network Error| E[Retry with Timeout]
    B -->|Configuration Error| F[Display Setup Instructions]
    
    C --> G{More Models?}
    G -->|Yes| C
    G -->|No| H[Show Final Error]
    
    E --> I{Retry Count}
    I -->|< 3| E
    I -->|≥ 3| H
    
    style A fill:#f44336,color:#fff
    style H fill:#f44336,color:#fff
    style C fill:#ff9800
    style E fill:#ff9800
```

---

## Performance Optimization

### Frontend Optimizations

1. **Debouncing**: Prevents rapid repeated requests
2. **TypeWriter Effect**: Smooth text rendering without blocking UI
3. **Staggered Animations**: Reduces layout thrashing
4. **Request State Management**: Prevents duplicate processing
5. **AbortController**: Cancels stuck requests

### Backend Optimizations

1. **Model Fallback**: Ensures quick recovery from unavailable models
2. **Timeout Handling**: Prevents indefinite hanging
3. **Efficient Logging**: Append-only JSONL for minimal I/O overhead
4. **Environment Caching**: Loads configuration once at startup

### Performance Metrics

- **Target Response Time**: < 2 seconds for most queries
- **Timeout Limit**: 120 seconds for API calls
- **Animation Duration**: 300-600ms for smooth transitions
- **TypeWriter Speed**: 5ms per character for natural reading

---

## Security Considerations

### API Key Security

- **Storage**: API keys stored in `.env` file (never committed to git)
- **Server-Side Only**: Keys never exposed to client-side JavaScript
- **Environment Variables**: Loaded using `python-dotenv` for secure configuration

### Input Validation

- **Function Validation**: Only accepts predefined function names
- **Input Sanitization**: Trims whitespace and validates non-empty input
- **Type Checking**: Ensures proper data types in API requests

### Feedback Privacy

- **Local Storage**: Feedback stored locally in JSONL format
- **No PII**: No personally identifiable information collected
- **Optional**: Feedback submission is entirely optional

### Rate Limiting

- **Model-Level**: Respects OpenRouter's rate limits
- **Request Throttling**: Client-side debouncing prevents abuse
- **Timeout Protection**: Prevents resource exhaustion

---

## Deployment Architecture

### Development Environment

```mermaid
graph LR
    A[Developer Machine] --> B[Python 3.12+]
    B --> C[Flask Development Server]
    C --> D[Port 5000]
    D --> E[Local Browser]
    
    style A fill:#e3f2fd
    style C fill:#fff3e0
    style E fill:#e8f5e9
```

### Production Recommendations

For production deployment, consider:

1. **WSGI Server**: Use Gunicorn or uWSGI instead of Flask's development server
2. **Environment Management**: Use proper environment variable management
3. **HTTPS**: Enable SSL/TLS for secure communication
4. **Rate Limiting**: Implement API rate limiting
5. **Monitoring**: Add application monitoring and logging
6. **Database**: Consider SQLite or PostgreSQL for feedback storage
7. **CDN**: Serve static assets via CDN for better performance
8. **Load Balancing**: Add load balancer for high availability

---

## File Structure

```
ai-assistant-app/
├── app.py                      # Flask backend application
├── requirements.txt            # Python dependencies
├── .env                        # Environment configuration (API keys, models)
├── .gitignore                  # Git ignore rules
├── README.md                   # Project documentation
├── HARIOS_DOCUMENTATION.md     # This technical documentation
├── templates/
│   └── index.html             # Main HTML template
├── static/
│style.css                     # Styling and animations
│   └── script.js              # Client-side JavaScript logic
└── feedback_log.jsonl          # User feedback log (created automatically)
```

---

## Technology Stack

### Backend
- **Python 3.12+**: Core programming language
- **Flask 3.0.3**: Web framework
- **Requests 2.32.3**: HTTP client library
- **python-dotenv 1.0.1**: Environment variable management

### Frontend
- **HTML5**: Markup structure
- **CSS3**: Styling and animations
- **Vanilla JavaScript**: Client-side logic
- **Google Fonts**: Typography (Inter, Fraunces, JetBrains Mono)

### External Services
- **OpenRouter API**: AI model gateway
- **Multiple AI Models**: Various free and paid models

---

## Future Enhancements

### Planned Features

1. **Streaming Responses**: Real-time token streaming using Server-Sent Events
2. **Chat History**: Persistent conversation history with SQLite backend
3. **User Authentication**: Multi-user support with personalized settings
4. **Advanced Analytics**: Detailed usage statistics and feedback analysis
5. **Model Per-Function**: Different models for different functions
6. **Export Options**: PDF, Markdown, and other format exports
7. **Voice Input**: Speech-to-text integration
8. **Mobile App**: Native mobile application

### Scalability Considerations

- **Horizontal Scaling**: Multiple application instances behind load balancer
- **Caching**: Redis for response caching
- **Database Migration**: Move from file-based to proper database
- **Microservices**: Separate components into independent services

---

## Conclusion

Harios represents a modern, well-architected AI assistant application that demonstrates best practices in:

- **Clean Architecture**: Separation of concerns between frontend and backend
- **Error Handling**: Robust fallback mechanisms and error recovery
- **User Experience**: Smooth animations and intuitive interface
- **Performance**: Optimized for speed and reliability
- **Security**: Proper API key management and input validation
- **Maintainability**: Clean code structure and comprehensive documentation

The application serves as an excellent foundation for further AI-powered features and can be easily extended to support additional functions, models, and capabilities.

---

*Document Version: 1.0*  
*Last Updated: July 26, 2026*  
*Application: Harios AI Assistant*

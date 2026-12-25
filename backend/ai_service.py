import re
import json
import logging
from collections import Counter
import math

logger = logging.getLogger(__name__)

# Basic English Stopwords for Local Search & Heuristics
STOPWORDS = {
    'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours', 
    'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her', 'hers', 'herself', 
    'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves', 'what', 'which', 
    'who', 'whom', 'this', 'that', 'these', 'those', 'am', 'is', 'are', 'was', 'were', 'be', 
    'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'a', 'an', 
    'the', 'and', 'but', 'if', 'or', 'because', 'as', 'until', 'while', 'of', 'at', 'by', 'for', 
    'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 
    'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 
    'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 
    'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 
    'only', 'own', 'same', 'so', 'than', 'too', 'very', 's', 't', 'can', 'will', 'just', 'don', 
    'should', 'now', 'd', 'll', 'm', 'o', 're', 've', 'y', 'ain', 'aren', 'couldn', 'didn', 
    'doesn', 'hadn', 'hasn', 'haven', 'isn', 'ma', 'mightn', 'mustn', 'needn', 'shan', 'shouldn', 
    'wasn', 'weren', 'won', 'wouldn'
}

def clean_and_tokenize(text):
    text = text.lower()
    words = re.findall(r'[a-z0-9]+', text)
    return [w for w in words if w not in STOPWORDS and len(w) > 1]

def calculate_cosine_similarity(text1, text2):
    tokens1 = clean_and_tokenize(text1)
    tokens2 = clean_and_tokenize(text2)
    
    if not tokens1 or not tokens2:
        return 0.0
        
    vec1 = Counter(tokens1)
    vec2 = Counter(tokens2)
    
    intersection = set(vec1.keys()) & set(vec2.keys())
    numerator = sum(vec1[x] * vec2[x] for x in intersection)
    
    sum1 = sum(val**2 for val in vec1.values())
    sum2 = sum(val**2 for val in vec2.values())
    denominator = math.sqrt(sum1) * math.sqrt(sum2)
    
    if not denominator:
        return 0.0
    return float(numerator) / denominator

# --- Gemini API Helper Functions ---
def get_gemini_client(api_key):
    try:
        import google.generativeai as genai
        genai.configure(api_key=api_key)
        # Using a reliable model version
        return genai.GenerativeModel('gemini-2.5-flash')
    except Exception as e:
        logger.error(f"Failed to initialize Gemini Client: {e}")
        return None

# --- Semantic Search ---
def search_notes_locally(query, notes):
    query_tokens = clean_and_tokenize(query)
    if not query_tokens:
        # Return all notes if query is empty or only stopwords
        return [{'note': note, 'score': 1.0, 'reason': 'All matching'} for note in notes]
        
    results = []
    for note in notes:
        score = 0.0
        match_reason = []
        
        # Exact title match (high weight)
        if query.lower() in note['title'].lower():
            score += 5.0
            match_reason.append("Title contains query")
            
        # Title token overlaps
        title_tokens = clean_and_tokenize(note['title'])
        title_overlap = set(query_tokens) & set(title_tokens)
        if title_overlap:
            score += len(title_overlap) * 2.0
            match_reason.append(f"Title overlaps: {', '.join(title_overlap)}")
            
        # Tag matches (medium weight)
        tags = [t.strip().lower() for t in note['tags'].split(',') if t.strip()]
        tag_overlap = set(query_tokens) & set(tags)
        if tag_overlap:
            score += len(tag_overlap) * 3.0
            match_reason.append(f"Matching tags: #{', #'.join(tag_overlap)}")
            
        # Content similarity
        similarity = calculate_cosine_similarity(query, note['content'])
        if similarity > 0.05:
            score += similarity * 4.0
            match_reason.append(f"Content relevance: {int(similarity * 100)}%")
            
        if score > 0:
            results.append({
                'note': note,
                'score': round(score, 2),
                'reason': "; ".join(match_reason) if match_reason else "Content matched"
            })
            
    # Sort by score descending
    results.sort(key=lambda x: x['score'], reverse=True)
    return results

def search_notes_gemini(query, notes, api_key):
    model = get_gemini_client(api_key)
    if not model:
        return search_notes_locally(query, notes)
        
    notes_list_input = [
        {"id": n["id"], "title": n["title"], "content": n["content"][:200] + "..." if len(n["content"]) > 200 else n["content"]}
        for n in notes
    ]
    
    prompt = f"""
    You are an AI semantic search assistant for 'Lilac', a Personal Knowledge Garden app.
    Given the user's semantic search query, evaluate how conceptually relevant each note from the provided notes list is.
    
    Query: "{query}"
    
    Notes List:
    {json.dumps(notes_list_input)}
    
    Respond STRICTLY in JSON format as a list of objects. Each object must contain:
    - "id": (int) the ID of the note
    - "score": (float between 0.0 and 1.0) the relevance score
    - "reason": (string) a very short explanation of why it fits the query
    
    Example response structure:
    [
      {{"id": 1, "score": 0.85, "reason": "Discusses algorithms and data loops related to code learning"}},
      {{"id": 2, "score": 0.12, "reason": "Unrelated topic"}}
    ]
    
    Only return notes with a score greater than 0.15. Sort the list by score descending.
    Do not add markdown formatting or wrappers other than JSON.
    """
    
    try:
        response = model.generate_content(prompt)
        # Strip markdown wrappers if any
        text = response.text.strip()
        if text.startswith("```json"):
            text = text.split("```json")[1].split("```")[0].strip()
        elif text.startswith("```"):
            text = text.split("```")[1].split("```")[0].strip()
            
        relevance_data = json.loads(text)
        rel_map = {item["id"]: item for item in relevance_data}
        
        results = []
        for note in notes:
            if note["id"] in rel_map:
                item = rel_map[note["id"]]
                results.append({
                    'note': note,
                    'score': item['score'],
                    'reason': item['reason']
                })
        results.sort(key=lambda x: x['score'], reverse=True)
        return results
    except Exception as e:
        logger.error(f"Gemini semantic search error, falling back to local: {e}")
        return search_notes_locally(query, notes)

# --- Connection Suggestions ---
def suggest_connections_locally(notes, connections):
    existing_edges = set()
    for conn in connections:
        existing_edges.add((min(conn['source_id'], conn['target_id']), max(conn['source_id'], conn['target_id'])))
        
    suggestions = []
    
    # Compare all pairs of notes
    for i in range(len(notes)):
        for j in range(i + 1, len(notes)):
            n1 = notes[i]
            n2 = notes[j]
            
            s_id, t_id = min(n1['id'], n2['id']), max(n1['id'], n2['id'])
            if (s_id, t_id) in existing_edges:
                continue
                
            reasons = []
            score = 0.0
            
            # Tag overlap
            tags1 = {t.strip().lower() for t in n1['tags'].split(',') if t.strip()}
            tags2 = {t.strip().lower() for t in n2['tags'].split(',') if t.strip()}
            tag_overlap = tags1 & tags2
            if tag_overlap:
                score += len(tag_overlap) * 0.3
                reasons.append(f"Both share tags: #{', #'.join(tag_overlap)}")
                
            # Content similarity
            content_sim = calculate_cosine_similarity(n1['content'], n2['content'])
            if content_sim > 0.15:
                score += content_sim
                reasons.append(f"High content similarity ({int(content_sim * 100)}%)")
                
            # If notes belong to the same project or name references
            if n1['title'].lower() in n2['content'].lower() or n2['title'].lower() in n1['content'].lower():
                score += 0.4
                reasons.append("One note references the other's title")
                
            if score >= 0.2:
                suggestions.append({
                    'source_id': s_id,
                    'target_id': t_id,
                    'source_title': n1['title'],
                    'target_title': n2['title'],
                    'reason': " and ".join(reasons) if reasons else "Conceptual similarity detected",
                    'score': round(min(score, 1.0), 2)
                })
                
    suggestions.sort(key=lambda x: x['score'], reverse=True)
    return suggestions[:8] # return top 8 suggestions

def suggest_connections_gemini(notes, connections, api_key):
    model = get_gemini_client(api_key)
    if not model:
        return suggest_connections_locally(notes, connections)
        
    notes_summary = [
        {"id": n["id"], "title": n["title"], "tags": n["tags"], "content": n["content"][:150] + "..."}
        for n in notes
    ]
    
    existing_edges = [
        {"source_id": c["source_id"], "target_id": c["target_id"]}
        for c in connections
    ]
    
    prompt = f"""
    You are an AI Knowledge Graph Architect.
    Analyze the user's notes and their current connection map. Identify up to 6 new, meaningful connections between notes that are NOT currently connected but share key ideas, systems, analogies, or projects.
    
    Notes:
    {json.dumps(notes_summary)}
    
    Existing connections:
    {json.dumps(existing_edges)}
    
    Recommend new connections. Return a JSON list of objects, each containing:
    - "source_id": (int) the ID of the first note
    - "target_id": (int) the ID of the second note
    - "reason": (string) a concise, engaging one-sentence explanation of why they connect (e.g. 'Both discuss solar energy conversion mechanisms' or 'Connecting neural nets with project Auto-Garden implementation').
    
    Ensure you return a valid JSON list. Do not add formatting like ```json or any other markers.
    """
    
    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```json"):
            text = text.split("```json")[1].split("```")[0].strip()
        elif text.startswith("```"):
            text = text.split("```")[1].split("```")[0].strip()
            
        data = json.loads(text)
        
        # Populate titles and mock score
        suggestions = []
        note_map = {n["id"]: n for n in notes}
        for item in data:
            s_id = item["source_id"]
            t_id = item["target_id"]
            if s_id in note_map and t_id in note_map:
                suggestions.append({
                    'source_id': min(s_id, t_id),
                    'target_id': max(s_id, t_id),
                    'source_title': note_map[s_id]['title'],
                    'target_title': note_map[t_id]['title'],
                    'reason': item['reason'],
                    'score': 0.95
                })
        return suggestions
    except Exception as e:
        logger.error(f"Gemini connection suggestions error: {e}")
        return suggest_connections_locally(notes, connections)

# --- Knowledge Gaps ---
def detect_knowledge_gaps_locally(notes):
    gaps = []
    
    # Calculate stats
    categories = [n['category'] for n in notes]
    tags = []
    for n in notes:
        tags.extend([t.strip().lower() for t in n['tags'].split(',') if t.strip()])
        
    tag_counts = Counter(tags)
    cat_counts = Counter(categories)
    
    # Gap 1: AI but no Math
    has_ai = any(t in tag_counts for t in ['ai', 'ml', 'deeplearning', 'neuralnetworks', 'machinelearning'])
    has_math = any(t in tag_counts for t in ['math', 'mathematics', 'statistics', 'probability', 'calculus', 'algebra'])
    if has_ai and not has_math:
        gaps.append({
            'topic': 'Probability & Statistics for Machine Learning',
            'explanation': 'You have several notes regarding AI and Machine Learning, but your garden lacks the mathematical foundations of probability, linear algebra, or statistical validation.',
            'suggested_action': 'Plant a note about probability basics, Bayes theorem, or matrices.'
        })
        
    # Gap 2: Coding but no Git/Version Control
    has_code = any(t in tag_counts for t in ['python', 'coding', 'programming', 'javascript', 'html', 'css', 'react'])
    has_git = any(t in tag_counts for t in ['git', 'github', 'versioncontrol', 'deployment'])
    if has_code and not has_git:
        gaps.append({
            'topic': 'Version Control & Git',
            'explanation': 'You are growing notes about coding and libraries, but you haven\'t documented code versioning or repository control.',
            'suggested_action': 'Create a note explaining essential Git commands (commit, push, merge) or branching models.'
        })
        
    # Gap 3: Ideas but no business/validation
    has_ideas = any(n['category'] == '💡 Ideas' for n in notes)
    has_val = any(t in tag_counts for t in ['marketing', 'validation', 'sales', 'business', 'customers'])
    if has_ideas and not has_val:
        gaps.append({
            'topic': 'Idea Validation & Customer Development',
            'explanation': 'You have planted creative project and startup concepts, but you do not have research on how to validate these ideas with actual users or run customer interviews.',
            'suggested_action': 'Plant a seed note detailing customer development questions or landing page tests.'
        })
        
    # Gap 4: Balance the garden categories
    if cat_counts.get('🧠 Personal Thoughts', 0) == 0:
        gaps.append({
            'topic': 'Daily Reflection & Journaling',
            'explanation': 'Your garden is highly technical, but is missing personal reflection notes or journaling seeds which promote holistic knowledge growing.',
            'suggested_action': 'Create a short note detailing your thoughts, challenges, or highlights of today.'
        })
        
    if not gaps:
        gaps.append({
            'topic': 'Explore a New Category',
            'explanation': 'Your garden is growing nicely! To diversify, consider starting a research category where you summarize academic papers or articles you read.',
            'suggested_action': 'Write a research note summarizing an interesting article you read recently.'
        })
        
    return gaps[:3]

def detect_knowledge_gaps_gemini(notes, api_key):
    model = get_gemini_client(api_key)
    if not model:
        return detect_knowledge_gaps_locally(notes)
        
    notes_summary = [
        {"title": n["title"], "category": n["category"], "tags": n["tags"]}
        for n in notes
    ]
    
    prompt = f"""
    You are an AI Learning Companion and Knowledge Garden Guide.
    Analyze the list of note titles, categories, and tags currently in the user's garden.
    Identify 2 logical 'knowledge gaps' or missing pieces that the user should learn or document next based on what they've already written. Be specific, insightful, and constructive.
    
    Current Garden Structure:
    {json.dumps(notes_summary)}
    
    Return a JSON list of objects, each containing:
    - "topic": (string) Name of the missing area (e.g. 'Data Normalization in databases' or 'Market pricing mechanisms')
    - "explanation": (string) A short explanation of why this is a gap based on their current notes.
    - "suggested_action": (string) A clear instruction on what seed note they should write next.
    
    Do not add formatting like ```json or any other markdown wrappers.
    """
    
    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```json"):
            text = text.split("```json")[1].split("```")[0].strip()
        elif text.startswith("```"):
            text = text.split("```")[1].split("```")[0].strip()
            
        return json.loads(text)
    except Exception as e:
        logger.error(f"Gemini knowledge gaps error: {e}")
        return detect_knowledge_gaps_locally(notes)

# --- Learning Path Generator ---
PREDEFINED_PATHS = {
    "artificial intelligence": [
        {"step_number": 1, "title": "Python Programming Foundations", "description": "Learn syntax, control flow, functions, and key libraries like NumPy.", "category": "🌱 Learning"},
        {"step_number": 2, "title": "Linear Algebra & Probability", "description": "Understand vectors, matrices, calculus derivatives, and Bayes probability theorem.", "category": "🌱 Learning"},
        {"step_number": 3, "title": "Classical Machine Learning", "description": "Study supervised and unsupervised algorithms: linear regression, decision trees, k-means, and evaluation metrics.", "category": "🌱 Learning"},
        {"step_number": 4, "title": "Deep Learning & Neural Networks", "description": "Understand feedforward networks, backpropagation, and deep architectures like CNNs and Transformers.", "category": "🌿 Growing"},
        {"step_number": 5, "title": "AI Project & Deployment", "description": "Build a real-world AI project, deploy it using FastAPI/Flask, and write clean validation documentation.", "category": "🌳 Mature"}
    ],
    "machine learning": [
        {"step_number": 1, "title": "Python Programming Foundations", "description": "Learn syntax, control flow, functions, and key libraries like NumPy.", "category": "🌱 Learning"},
        {"step_number": 2, "title": "Linear Algebra & Probability", "description": "Understand vectors, matrices, calculus derivatives, and Bayes probability theorem.", "category": "🌱 Learning"},
        {"step_number": 3, "title": "Classical Machine Learning", "description": "Study supervised and unsupervised algorithms: linear regression, decision trees, k-means, and evaluation metrics.", "category": "🌱 Learning"},
        {"step_number": 4, "title": "Deep Learning & Neural Networks", "description": "Understand feedforward networks, backpropagation, and deep architectures like CNNs and Transformers.", "category": "🌿 Growing"},
        {"step_number": 5, "title": "AI Project & Deployment", "description": "Build a real-world AI project, deploy it using FastAPI/Flask, and write clean validation documentation.", "category": "🌳 Mature"}
    ],
    "web development": [
        {"step_number": 1, "title": "HTML5 & CSS3 Essentials", "description": "Master document structures, semantic tags, flexbox, CSS grid, and responsive styling.", "category": "🌱 Learning"},
        {"step_number": 2, "title": "JavaScript Fundamentals", "description": "Learn basic syntax, DOM manipulation, asynchronous programming, APIs, and ES6+ features.", "category": "🌱 Learning"},
        {"step_number": 3, "title": "Modern Frontend (React & Vite)", "description": "Understand components, state management, routing, Hooks, and styles utilizing Tailwind CSS.", "category": "🌱 Learning"},
        {"step_number": 4, "title": "Backend Services (Node.js or Python FastAPI)", "description": "Build RESTful APIs, manage HTTP routes, set up middlewares, and implement authentication.", "category": "🌿 Growing"},
        {"step_number": 5, "title": "Database Storage & Deployment", "description": "Connect your backend to SQL/NoSQL databases, run deployments, and set up CI/CD workflows.", "category": "🌳 Mature"}
    ],
    "startup development": [
        {"step_number": 1, "title": "Problem Identification", "description": "Identify a painful user problem, define a hypothesis, and research the target market size.", "category": "💡 Ideas"},
        {"step_number": 2, "title": "Customer Interviews", "description": "Conduct non-leading user interviews to validate the pain point and refine the product thesis.", "category": "📚 Research"},
        {"step_number": 3, "title": "Minimum Viable Product (MVP)", "description": "Define the core feature set and build a rapid prototype using low-code or simple frameworks.", "category": "🌱 Learning"},
        {"step_number": 4, "title": "Product Launch & Feedback", "description": "Deploy to early adopters, collect usage data, measure retention metrics, and iterate on feedback.", "category": "🌿 Growing"},
        {"step_number": 5, "title": "Distribution & Scaling", "description": "Set up growth loops, marketing channels, and focus on customer retention and monetization.", "category": "🌳 Mature"}
    ]
}

def generate_learning_path_locally(goal_topic):
    normalized = goal_topic.lower().strip()
    
    # Try direct match or substring match
    for key, path in PREDEFINED_PATHS.items():
        if key in normalized or normalized in key:
            return path
            
    # Generic path generator if no templates match
    return [
        {"step_number": 1, "title": f"Foundations of {goal_topic}", "description": f"Learn the introductory core theories, key terms, and fundamentals of {goal_topic}.", "category": "🌱 Learning"},
        {"step_number": 2, "title": f"Core Techniques in {goal_topic}", "description": f"Explore intermediate concepts, standard practices, and primary methodologies of {goal_topic}.", "category": "🌱 Learning"},
        {"step_number": 3, "title": f"Advanced {goal_topic} Concepts", "description": f"Master the deep applications, critical analyses, and complex scenarios in {goal_topic}.", "category": "🌿 Growing"},
        {"step_number": 4, "title": f"Practical Projects & Case Studies", "description": f"Implement a comprehensive personal project or review complex case studies to solidify your understanding of {goal_topic}.", "category": "🌳 Mature"}
    ]

def generate_learning_path_gemini(goal_topic, api_key):
    model = get_gemini_client(api_key)
    if not model:
        return generate_learning_path_locally(goal_topic)
        
    prompt = f"""
    You are an AI Academic Advisor and Learning Planner.
    The user wants a structured, custom learning roadmap to learn about: "{goal_topic}".
    Create a step-by-step roadmap containing 4 to 6 logical learning modules.
    For each step, specify:
    - step_number: (int starting from 1)
    - title: (string) short title of the step
    - description: (string) brief description of what they will learn in this step
    - category: (string matching exactly: '🌱 Learning', '💡 Ideas', '📚 Research', or '🧠 Personal Thoughts')
    
    Respond strictly in JSON format as a list of these objects. Do not add markdown backticks.
    """
    
    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```json"):
            text = text.split("```json")[1].split("```")[0].strip()
        elif text.startswith("```"):
            text = text.split("```")[1].split("```")[0].strip()
            
        return json.loads(text)
    except Exception as e:
        logger.error(f"Gemini learning path error: {e}")
        return generate_learning_path_locally(goal_topic)

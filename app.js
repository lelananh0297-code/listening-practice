/* =====================================================
   LISTENING PRACTICE
   Complete app.js (Fixed & Hardened)
   ===================================================== */


/* =====================================================
1. LISTENING TEST
   Audio left - PDF right / Audio on top - PDF underneath
   (Placeholder: implement test logic here if needed)
   ===================================================== */

/* =====================================================
1. LISTENING TEST
   Topic list -> Individual test page
   Audio on top - PDF underneath
   ===================================================== */

document.addEventListener("DOMContentLoaded", async () => {
    const topicList = document.getElementById("topic-list");

    // Only run on Listening Test page
    if (!topicList) return;

    const pageTitle = document.getElementById("page-title");
    const backLink = document.getElementById("page-back-link");

    if (typeof supabaseClient === "undefined") {
        topicList.textContent = "Cannot connect to Supabase.";
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const topicId = params.get("id");

    try {
        // LOAD PUBLISHED TOPICS
        const { data: topics, error } = await supabaseClient
            .from("topics")
            .select("id, title, description, audio_path, pdf_path")
            .eq("status", "published")
            .order("sort_order", { ascending: true });

        if (error) throw error;

        topicList.replaceChildren();

        // =============================================
        // TOPIC LIST PAGE
        // =============================================

        if (!topicId) {
            if (pageTitle) {
                pageTitle.innerHTML =
                    "<span>🌷</span><h2>Choose a listening topic</h2><span>🎀</span>";
            }

            if (!topics || topics.length === 0) {
                topicList.textContent =
                    "No listening tests available yet.";
                return;
            }

            topics.forEach(topic => {
                const card = document.createElement("div");
                card.className = "topic-card";

                const heading = document.createElement("h3");
                heading.textContent = topic.title;

                const description = document.createElement("p");
                description.textContent = topic.description || "";

                const button = document.createElement("button");
                button.type = "button";
                button.textContent = "Start listening";

                button.addEventListener("click", () => {
                    window.location.href =
                        "test.html?id=" + encodeURIComponent(topic.id);
                });

                card.append(heading, description, button);
                topicList.appendChild(card);
            });

            return;
        }

        // =============================================
        // INDIVIDUAL TEST PAGE
        // =============================================

        const topic = (topics || []).find(
            item => String(item.id) === String(topicId)
        );

        if (!topic) {
            topicList.textContent = "Test not found or not published.";
            return;
        }

        if (pageTitle) {
            pageTitle.innerHTML = "";
            const heading = document.createElement("h2");
            heading.textContent = topic.title;
            pageTitle.appendChild(heading);
        }

        if (backLink) {
            backLink.href = "test.html";
            backLink.textContent = "← Back to topics";
        }

        const testContainer = document.createElement("section");
        testContainer.className = "individual-test-container";

        // AUDIO SECTION
        const audioSection = document.createElement("div");
        audioSection.className = "individual-audio-section";

        const audioHeading = document.createElement("h3");
        audioHeading.textContent = "🎧 Listen to the audio";

        audioSection.appendChild(audioHeading);

        if (topic.audio_path) {
            const { data: audioData } = supabaseClient.storage
                .from("listening-audio")
                .getPublicUrl(topic.audio_path);

            const audio = document.createElement("audio");
            audio.className = "individual-test-audio";
            audio.controls = true;
            audio.preload = "metadata";
            audio.src = audioData.publicUrl;

            audioSection.appendChild(audio);
        } else {
            const message = document.createElement("p");
            message.textContent = "Audio is not available.";
            audioSection.appendChild(message);
        }

        testContainer.appendChild(audioSection);

        // PDF SECTION
        const pdfSection = document.createElement("div");
        pdfSection.className = "individual-pdf-section";

        const pdfHeading = document.createElement("h3");
        pdfHeading.textContent = "📄 Test Worksheet";

        pdfSection.appendChild(pdfHeading);

        if (topic.pdf_path) {
            const { data: pdfData } = supabaseClient.storage
                .from("listening-pdf")
                .getPublicUrl(topic.pdf_path);

            const pdf = document.createElement("iframe");
            pdf.className = "individual-test-pdf";
            pdf.src = pdfData.publicUrl;
            pdf.title = topic.title + " worksheet";
            pdf.loading = "lazy";

            pdfSection.appendChild(pdf);
        } else {
            const message = document.createElement("p");
            message.textContent = "No PDF worksheet available.";
            pdfSection.appendChild(message);
        }

        testContainer.appendChild(pdfSection);

        topicList.appendChild(testContainer);

    } catch (error) {
        console.error("Listening Test loading error:", error);
        topicList.textContent =
            "Unable to load listening tests: " + error.message;
    }
});


/* =====================================================
2. LISTENING DICTATION
   Topic list -> Individual practice page
   Word Mode: Conversation by conversation
   Sentence Mode: One sentence at a time
   ===================================================== */


/* =====================================================
2. LISTENING DICTATION
   Topic list -> Individual practice page
   Word Mode: Conversation by conversation
   Sentence Mode: One sentence at a time
   ===================================================== */

document.addEventListener("DOMContentLoaded", async () => {
    const topicList = document.getElementById("dictation-topic-list");
    if (!topicList) return;

    const practice = document.getElementById("dictation-practice");
    const title = document.getElementById("dictation-title");
    const content = document.getElementById("dictation-content");

    const wordButton = document.getElementById("word-mode-btn");
    const sentenceButton = document.getElementById("sentence-mode-btn");
    const backButton = document.getElementById("back-to-topics");

    if (!practice || !title || !content) return;

    if (typeof supabaseClient === "undefined") {
        topicList.textContent = "Cannot connect to Supabase.";
        return;
    }

    // STATE
    let currentTopic = null;
    let sentences = [];
    let currentMode = "word";
    let currentIndex = 0;
    let wordDifficulty = "easy";
    let sharedAudio = null;

    const params = new URLSearchParams(window.location.search);
    const topicId = params.get("id");

    // REGISTER BUTTON EVENTS BEFORE LOADING TOPIC
    if (wordButton) {
        wordButton.addEventListener("click", () => {
            if (!sentences.length) return;
            showMode("word");
        });
    }

    if (sentenceButton) {
        sentenceButton.addEventListener("click", () => {
            if (!sentences.length) return;
            showMode("sentence");
        });
    }

    if (backButton) {
        backButton.addEventListener("click", () => {
            window.location.href = "dictation.html";
        });
    }

    // LOAD PUBLISHED TOPICS
    let topics;

    try {
        const { data, error } = await supabaseClient
            .from("topics")
            .select("id, title, description, audio_path")
            .eq("status", "published")
            .order("sort_order", { ascending: true });

        if (error) throw error;

        topics = data || [];

    } catch (error) {
        console.error("Dictation topic loading error:", error);
        topicList.textContent =
            "Unable to load dictation topics: " + error.message;
        return;
    }

    topicList.replaceChildren();

    if (topics.length === 0) {
        topicList.textContent = "No dictation topics available yet.";
        return;
    }

    // OPEN SELECTED TOPIC
    if (topicId) {
        const selectedTopic = topics.find(
            topic => String(topic.id) === String(topicId)
        );

        if (!selectedTopic) {
            topicList.textContent = "Topic not found.";
            return;
        }

        await openTopic(selectedTopic);
        return;
    }

    // DISPLAY TOPIC LIST
    topics.forEach(topic => {
        const card = document.createElement("div");
        card.className = "topic-card";

        const heading = document.createElement("h3");
        heading.textContent = topic.title;

        const description = document.createElement("p");
        description.textContent = topic.description || "";

        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Start practising";

        button.addEventListener("click", () => {
            window.location.href =
                "dictation.html?id=" + encodeURIComponent(topic.id);
        });

        card.append(heading, description, button);
        topicList.appendChild(card);
    });

    // LOAD TOPIC SENTENCES
    async function openTopic(topic) {
        try {
            currentTopic = topic;
            sharedAudio = null;

            const { data, error } = await supabaseClient
                .from("sentences")
                .select(
                    "id, sentence_order, sentence_text, part, speaker, conversation_no"
                )
                .eq("topic_id", topic.id)
                .order("sentence_order", { ascending: true });

            if (error) throw error;

            sentences = data || [];

            if (sentences.length === 0) {
                alert("This topic has no dictation sentences yet.");
                return;
            }

            title.textContent = topic.title;

            topicList.hidden = true;
            practice.hidden = false;

            currentIndex = 0;
            showMode("word");

        } catch (error) {
            console.error("Dictation script loading error:", error);
            alert("Unable to load the dictation script: " + error.message);
        }
    }

    // SHARED AUDIO
    function createAudio() {
        if (!sharedAudio) {
            sharedAudio = document.createElement("audio");
            sharedAudio.controls = true;
            sharedAudio.preload = "auto";
            sharedAudio.className = "topic-audio";

            if (currentTopic && currentTopic.audio_path) {
                const { data } = supabaseClient.storage
                    .from("listening-audio")
                    .getPublicUrl(currentTopic.audio_path);

                sharedAudio.src = data.publicUrl;
            }
        }

        return sharedAudio;
    }

    // SWITCH MODES
    function showMode(mode) {
        currentMode = mode;
        currentIndex = 0;
        renderCurrentSentence();
    }

    // RENDER CURRENT MODE
    function renderCurrentSentence() {
        content.replaceChildren();

        if (currentMode === "word") {
            showWordMode();
        } else {
            showSentenceMode();
        }
    }

    // ================================================
    // WORD MODE
    // ================================================

    function showWordMode() {
        const audio = createAudio();

        const heading = document.createElement("h3");
        heading.textContent = "Word Dictation";

        const instruction = document.createElement("p");
        instruction.textContent =
            "Listen to each conversation and complete the missing words.";

        const conversationMap = new Map();

        sentences.forEach(sentence => {
            const conversationNo = sentence.conversation_no ?? null;

            if (!conversationMap.has(conversationNo)) {
                conversationMap.set(conversationNo, []);
            }

            conversationMap.get(conversationNo).push(sentence);
        });

        const conversations = [...conversationMap.entries()]
            .sort((a, b) => {
                if (a[0] == null) return 1;
                if (b[0] == null) return -1;
                return Number(a[0]) - Number(b[0]);
            });

        const hasUnassignedSentences = sentences.some(
            sentence => sentence.conversation_no == null
        );

        // DIFFICULTY SELECTOR
        const difficulty = document.createElement("div");
        difficulty.className = "word-difficulty";

        const difficultyLabel = document.createElement("p");
        difficultyLabel.textContent = "Choose your difficulty:";

        const difficultySelect = document.createElement("select");

        [
            { value: "easy", text: "Easy" },
            { value: "medium", text: "Medium" },
            { value: "hard", text: "Hard" }
        ].forEach(optionData => {
            const option = document.createElement("option");
            option.value = optionData.value;
            option.textContent = optionData.text;
            difficultySelect.appendChild(option);
        });

        difficultySelect.value = wordDifficulty;
        difficulty.append(difficultyLabel, difficultySelect);

        const warning = document.createElement("p");

        if (hasUnassignedSentences) {
            warning.textContent =
                "Some sentences have not been assigned to conversations yet.";
            warning.style.color = "#d35454";
        }

        const progress = document.createElement("p");
        progress.className = "conversation-progress";

        const exercise = document.createElement("div");
        exercise.className = "word-dictation-exercise";

        const check = document.createElement("button");
        check.type = "button";
        check.textContent = "Check Answers";

        const feedback = document.createElement("div");
        feedback.className = "word-dictation-feedback";

        let currentConversationIndex = 0;
        let totalCorrect = 0;
        let totalQuestions = 0;

        function renderConversation() {
            exercise.replaceChildren();

            feedback.textContent = "";
            check.style.display = "inline-block";
            check.disabled = false;

            if (currentConversationIndex >= conversations.length) {
                showFinalResult();
                return;
            }

            const [conversationNo, conversationSentences] =
                conversations[currentConversationIndex];

            progress.textContent =
                `Conversation ${currentConversationIndex + 1} of ${conversations.length}`;

            const conversationTitle = document.createElement("h4");

            conversationTitle.textContent =
                conversationNo == null
                    ? "Unassigned conversation"
                    : `Conversation ${conversationNo}`;

            exercise.appendChild(conversationTitle);

            conversationSentences.forEach(sentence => {
                const sentenceBlock = document.createElement("div");
                sentenceBlock.className = "word-dictation-sentence";

                if (sentence.speaker) {
                    const speaker = document.createElement("strong");
                    speaker.textContent = sentence.speaker + ": ";
                    sentenceBlock.appendChild(speaker);
                }

                const words = sentence.sentence_text.match(/\S+/g) || [];

                const cleanWords = words.map(word => {
                    const match = word.match(
                        /^([("'“‘]*)([\w'’-]+)([.,!?;:)"'”’]*)$/
                    );

                    return match
                        ? {
                            original: word,
                            prefix: match[1],
                            answer: match[2],
                            suffix: match[3]
                        }
                        : {
                            original: word,
                            prefix: "",
                            answer: word,
                            suffix: ""
                        };
                });

                let minBlanks = 1;
                let maxBlanks = 2;

                if (wordDifficulty === "medium") {
                    minBlanks = 2;
                    maxBlanks = 4;
                } else if (wordDifficulty === "hard") {
                    minBlanks = 3;
                    maxBlanks = 5;
                }

                const availableIndexes = cleanWords
                    .map((word, index) => index)
                    .filter(index =>
                        /^[\w'’-]+$/.test(cleanWords[index].answer)
                    );

                const blankCount = Math.min(
                    availableIndexes.length,
                    Math.max(
                        minBlanks,
                        Math.min(
                            maxBlanks,
                            Math.round(cleanWords.length / 5)
                        )
                    )
                );

                const shuffled = [...availableIndexes].sort(
                    () => Math.random() - 0.5
                );

                const blankIndexes = new Set(
                    shuffled.slice(0, blankCount)
                );

                cleanWords.forEach((word, index) => {
                    if (blankIndexes.has(index)) {
                        sentenceBlock.appendChild(
                            document.createTextNode(word.prefix)
                        );

                        const input = document.createElement("input");
                        input.type = "text";
                        input.placeholder = "Word";
                        input.className = "dictation-input";
                        input.dataset.answer = word.answer;
                        input.autocomplete = "off";
                        input.spellcheck = false;

                        sentenceBlock.appendChild(input);

                        sentenceBlock.appendChild(
                            document.createTextNode(word.suffix + " ")
                        );

                    } else {
                        sentenceBlock.appendChild(
                            document.createTextNode(word.original + " ")
                        );
                    }
                });

                exercise.appendChild(sentenceBlock);
            });
        }

        function normalizeWord(str) {
            return str
                .trim()
                .toLowerCase()
                .replace(/[’‘]/g, "'");
        }

        check.addEventListener("click", () => {
            const inputs = exercise.querySelectorAll("input.dictation-input");

            if (inputs.length === 0) {
                feedback.textContent = "No blanks in this conversation.";
                feedback.style.color = "#555";
                check.style.display = "none";
            } else {
                let correctCount = 0;

                inputs.forEach(input => {
                    const correct =
                        normalizeWord(input.value) ===
                        normalizeWord(input.dataset.answer);

                    input.disabled = true;
                    input.style.borderColor = correct ? "green" : "red";
                    input.style.backgroundColor = correct
                        ? "#e8f8e8"
                        : "#fff0f0";

                    if (correct) {
                        correctCount++;
                        input.title = "Correct";
                    } else {
                        input.title =
                            "Correct answer: " + input.dataset.answer;

                        const hint = document.createElement("span");
                        hint.className = "dictation-answer-hint";
                        hint.textContent = ` (${input.dataset.answer})`;
                        hint.style.color = "#d35454";
                        hint.style.fontWeight = "600";
                        hint.style.fontSize = "0.9em";
                        input.insertAdjacentElement("afterend", hint);
                    }
                });

                totalCorrect += correctCount;
                totalQuestions += inputs.length;

                feedback.textContent =
                    `Conversation score: ${correctCount}/${inputs.length} words correct.`;

                feedback.style.color =
                    correctCount === inputs.length ? "green" : "#d35454";

                check.style.display = "none";
            }

            const nextButton = document.createElement("button");
            nextButton.type = "button";

            const isLast =
                currentConversationIndex === conversations.length - 1;

            nextButton.textContent = isLast
                ? "Finish"
                : "Next Conversation";

            nextButton.addEventListener("click", () => {
                currentConversationIndex++;

                if (currentConversationIndex < conversations.length) {
                    renderConversation();
                } else {
                    showFinalResult();
                }
            });

            exercise.appendChild(nextButton);
        });

        function showFinalResult() {
            exercise.replaceChildren();

            progress.textContent = "All conversations completed!";
            check.style.display = "none";

            const resultTitle = document.createElement("h3");
            resultTitle.textContent = "Your Final Result";

            const result = document.createElement("p");
            result.textContent =
                `Total score: ${totalCorrect}/${totalQuestions} words correct.`;

            const percentage = totalQuestions
                ? Math.round((totalCorrect / totalQuestions) * 100)
                : 0;

            const percentageText = document.createElement("p");
            percentageText.textContent = `Accuracy: ${percentage}%`;

            exercise.append(
                resultTitle,
                result,
                percentageText
            );
        }

        difficultySelect.addEventListener("change", () => {
            wordDifficulty = difficultySelect.value;

            currentConversationIndex = 0;
            totalCorrect = 0;
            totalQuestions = 0;

            renderConversation();
        });

        content.append(
            heading,
            audio,
            instruction,
            difficulty,
            warning,
            progress,
            exercise,
            check,
            feedback
        );

        renderConversation();
    }

    // ================================================
    // SENTENCE MODE
    // ================================================

    function addSentenceHeading(sentence) {
        const heading = document.createElement("h3");

        heading.textContent =
            `${sentence.part || ""} — Sentence ${currentIndex + 1} / ${sentences.length}`;

        const speaker = document.createElement("p");

        speaker.textContent = sentence.speaker
            ? `Speaker: ${sentence.speaker}`
            : "";

        content.append(heading, speaker);
    }

    function showSentenceMode() {
        const sentence = sentences[currentIndex];

        if (!sentence) {
            content.textContent = "No sentence available.";
            return;
        }

        addSentenceHeading(sentence);

        const audio = createAudio();

        const instruction = document.createElement("p");
        instruction.textContent =
            "Listen and type the complete sentence.";

        const input = document.createElement("textarea");
        input.placeholder = "Type what you hear...";
        input.rows = 4;
        input.className = "dictation-sentence-input";

        const check = document.createElement("button");
        check.type = "button";
        check.textContent = "Check answer";

        const feedback = document.createElement("p");

        check.addEventListener("click", () => {
            const normalize = text =>
                text
                    .toLowerCase()
                    .trim()
                    .replace(/[’‘]/g, "'")
                    .replace(/[“”]/g, '"')
                    .replace(/[.,!?;:]/g, "")
                    .replace(/\s+/g, " ");

            const correct =
                normalize(input.value) ===
                normalize(sentence.sentence_text);

            feedback.textContent = correct
                ? "Correct! Well done!"
                : "Not quite. Correct answer: " + sentence.sentence_text;

            feedback.style.color = correct ? "green" : "red";
        });

        const next = createNextButton();

        content.append(
            audio,
            instruction,
            input,
            check,
            feedback,
            next
        );
    }

    // NEXT SENTENCE
    function createNextButton() {
        const button = document.createElement("button");
        button.type = "button";

        button.textContent =
            currentIndex === sentences.length - 1
                ? "Finish"
                : "Next sentence";

        button.addEventListener("click", () => {
            if (currentIndex < sentences.length - 1) {
                currentIndex++;
                renderCurrentSentence();

            } else {
                content.replaceChildren();

                const done = document.createElement("h3");
                done.textContent =
                    "You have completed this practice!";

                content.appendChild(done);
            }
        });

        return button;
    }
});


/* =====================================================
3. TEACHER LOGIN AND LOGOUT
   ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("login-form");
    if (!loginForm) return;

    const loginSection = document.getElementById("login-section");
    const adminSection = document.getElementById("admin-section");
    const loginMessage = document.getElementById("login-message");
    const logoutButton = document.getElementById("logout-button");

    async function checkTeacherLogin() {
        if (typeof supabaseClient === "undefined") {
            loginSection.hidden = false;
            adminSection.hidden = true;
            loginMessage.textContent = "Cannot connect to Supabase.";
            return false;
        }

        try {
            const { data: { session }, error: sessionError } =
                await supabaseClient.auth.getSession();

            if (sessionError) throw sessionError;

            if (!session) {
                loginSection.hidden = false;
                adminSection.hidden = true;
                return false;
            }

            const { data: isTeacher, error } =
                await supabaseClient.rpc("is_teacher");

            if (error) {
                throw error;
            }

            if (isTeacher !== true) {
                await supabaseClient.auth.signOut();

                loginSection.hidden = false;
                adminSection.hidden = true;

                loginMessage.textContent =
                    "This account does not have teacher access.";

                return false;
            }

            loginSection.hidden = true;
            adminSection.hidden = false;
            loginMessage.textContent = "";

            // Tell the topic manager that teacher login succeeded
            document.dispatchEvent(
                new CustomEvent("teacher-access-granted")
            );

            return true;

        } catch (error) {
            console.error("Teacher permission error:", error);

            loginSection.hidden = false;
            adminSection.hidden = true;

            loginMessage.textContent =
                "Unable to verify teacher access: " + error.message;

            return false;
        }
    }

    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        if (typeof supabaseClient === "undefined") {
            loginMessage.textContent = "Cannot connect to Supabase.";
            return;
        }

        const email =
            document.getElementById("email").value.trim();

        const password =
            document.getElementById("password").value;

        if (!email || !password) {
            loginMessage.textContent =
                "Please enter both email and password.";
            return;
        }

        loginMessage.textContent = "Logging in...";

        try {
            const { error } =
                await supabaseClient.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) {
                loginMessage.textContent =
                    "Login failed: " + error.message;
                return;
            }

            await checkTeacherLogin();

        } catch (error) {
            console.error("Login error:", error);

            loginMessage.textContent =
                "Login error: " + error.message;
        }
    });

    if (logoutButton) {
        logoutButton.addEventListener("click", async () => {
            try {
                const { error } =
                    await supabaseClient.auth.signOut();

                if (error) throw error;

                adminSection.hidden = true;
                loginSection.hidden = false;
                loginForm.reset();

                loginMessage.textContent = "You have logged out.";

            } catch (error) {
                loginMessage.textContent =
                    "Logout error: " + error.message;
            }
        });
    }

    checkTeacherLogin();
});


/* =====================================================
4. TRANSCRIPT PARSER
   ===================================================== */

function parseTranscript(script) {
    const lines = script.split(/\r?\n/);
    const spokenLines = [];

    let currentPart = "PART 1";
    let currentSpeaker = null;
    let currentText = "";
    let ignoredLines = 0;

    // Common abbreviations that end with a period but do NOT end a sentence
    const ABBR_PLACEHOLDER = "\u0000";
    const abbreviationRegex =
        /\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|a\.m|p\.m|U\.S|U\.K)\./gi;

    function splitSentencesSafely(text) {
        const normalized = text
            .replace(/\s*\.\s*\.\s*\.\s*/g, "... ")
            .trim();

        const protectedText = normalized.replace(
            abbreviationRegex,
            match => match.slice(0, -1) + ABBR_PLACEHOLDER
        );

        return protectedText
            .split(/(?<=[.!?])\s+(?=[A-Z"“‘])/)
            .map(s => s.replaceAll(ABBR_PLACEHOLDER, ".").trim())
            .filter(Boolean);
    }

    function saveCurrentSpeech() {
        if (!currentSpeaker || !currentText.trim()) return;

        const pieces = splitSentencesSafely(currentText);

        pieces.forEach(sentence => {
            spokenLines.push({
                part: currentPart,
                speaker: currentSpeaker,
                sentence_text: sentence,
                sentence_order: spokenLines.length + 1
            });
        });

        currentText = "";
    }

    for (const rawLine of lines) {
        const line = rawLine
            .trim()
            .replace(/^[•●▪\-]\s*/, "");

        if (!line) continue;

        const partMatch = line.match(/^PART\s+(\d+)\s*:?$/i);

        if (partMatch) {
            saveCurrentSpeech();
            currentSpeaker = null;
            currentPart = "PART " + partMatch[1];
            continue;
        }

        // Skip standalone question headings (e.g., "Example.", "One.", "Question 1.")
        if (/^(Example|One|Two|Three|Four|Five|Six|Seven|Question\s*\d+)\s*\.?$/i.test(line)) {
            saveCurrentSpeech();
            currentSpeaker = null;
            ignoredLines++;
            continue;
        }

        // Match valid speaker labels (letters, spaces, numbers, dots, parentheses; avoid timestamps like 01:20)
        const speakerMatch = line.match(
            /^([A-Za-z][A-Za-z0-9\s.'()-]{0,48}):\s*(.+)$/
        );

        if (speakerMatch) {
            saveCurrentSpeech();

            currentSpeaker = speakerMatch[1].trim();
            currentText = speakerMatch[2].trim();
            continue;
        }

        // A new line without a speaker continues the previous speaker
        if (currentSpeaker) {
            currentText += " " + line;
        } else {
            ignoredLines++;
        }
    }

    saveCurrentSpeech();

    return {
        sentences: spokenLines,
        ignoredLines
    };
}


/* =====================================================
5. TEACHER TOPIC MANAGEMENT
   Add / Edit / Publish / Unpublish
   ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
    const topicForm = document.getElementById("topic-form");
    if (!topicForm) return;

    const message = document.getElementById("admin-message");
    const topicList = document.getElementById("admin-topic-list");

    let currentAudioPath = "";
    let currentPdfPath = "";

    // -------------------------------------------------
    // CREATE STATUS SELECTOR
    // -------------------------------------------------

    let statusSelect = document.getElementById("topic-status");

    if (!statusSelect) {
        const statusField = document.createElement("div");
        statusField.className = "form-group";

        const statusLabel = document.createElement("label");
        statusLabel.textContent = "Publication status";

        statusSelect = document.createElement("select");
        statusSelect.id = "topic-status";
        statusSelect.name = "status";

        const draftOption = document.createElement("option");
        draftOption.value = "draft";
        draftOption.textContent = "Save as Draft";

        const publishedOption = document.createElement("option");
        publishedOption.value = "published";
        publishedOption.textContent = "Publish immediately";

        statusSelect.append(draftOption, publishedOption);
        statusLabel.htmlFor = "topic-status";

        statusField.append(statusLabel, statusSelect);

        const submitButton = topicForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton && submitButton.parentElement) {
            submitButton.parentElement.insertBefore(
                statusField,
                submitButton
            );
        } else {
            topicForm.appendChild(statusField);
        }
    }

    // -------------------------------------------------
    // CHECK TEACHER PERMISSION
    // -------------------------------------------------

    async function checkTeacher() {
        if (typeof supabaseClient === "undefined") return false;

        const {
            data: { session },
            error: sessionError
        } = await supabaseClient.auth.getSession();

        if (sessionError || !session) return false;

        const { data, error } =
            await supabaseClient.rpc("is_teacher");

        return !error && data === true;
    }

    // -------------------------------------------------
    // UPLOAD FILE
    // -------------------------------------------------

    async function uploadFile(bucket, file, slug) {
        const safeName = file.name.replace(
            /[^a-zA-Z0-9._-]/g,
            "_"
        );

        const path = `PET/${slug}/${Date.now()}-${safeName}`;

        const { error } = await supabaseClient.storage
            .from(bucket)
            .upload(path, file, {
                upsert: false,
                cacheControl: "3600"
            });

        if (error) throw error;

        return path;
    }

    // -------------------------------------------------
    // PUBLISH / UNPUBLISH
    // -------------------------------------------------

    async function changeTopicStatus(topic) {
        const newStatus =
            topic.status === "published"
                ? "draft"
                : "published";

        const action =
            newStatus === "published"
                ? "publish"
                : "unpublish";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} "${topic.title}"?`
        );

        if (!confirmed) return;

        try {
            if (!(await checkTeacher())) {
                throw new Error("Teacher permission is required.");
            }

            const { error } = await supabaseClient
                .from("topics")
                .update({ status: newStatus })
                .eq("id", topic.id);

            if (error) throw error;

            message.textContent =
                newStatus === "published"
                    ? `"${topic.title}" has been published successfully.`
                    : `"${topic.title}" has been unpublished successfully.`;

            await loadAdminTopics();

        } catch (error) {
            console.error("Change topic status error:", error);
            message.textContent = "Error: " + error.message;
        }
    }

    // -------------------------------------------------
    // LOAD ADMIN TOPICS
    // -------------------------------------------------

    async function loadAdminTopics() {
        if (!(await checkTeacher())) {
            topicList.textContent = "Please log in as a teacher.";
            return;
        }

        const { data, error } = await supabaseClient
            .from("topics")
            .select(
                "id, title, slug, status, audio_path, pdf_path, description, script, sort_order"
            )
            .order("sort_order", { ascending: true });

        if (error) {
            console.error("Load admin topics error:", error);
            topicList.textContent =
                "Unable to load topics: " + error.message;
            return;
        }

        topicList.replaceChildren();

        if (!data || data.length === 0) {
            topicList.textContent = "No topics created yet.";
            return;
        }

        data.forEach(topic => {
            const card = document.createElement("div");
            card.className = "topic-card";

            const heading = document.createElement("h4");
            heading.textContent = topic.title;

            const status = document.createElement("p");
            status.textContent =
                "Status: " +
                (topic.status === "published"
                    ? "Published"
                    : "Draft");

            // EDIT BUTTON
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";

            editButton.addEventListener("click", () => {
                document.getElementById("topic-id").value =
                    topic.id;

                document.getElementById("topic-title").value =
                    topic.title;

                document.getElementById("topic-slug").value =
                    topic.slug;

                document.getElementById("topic-description").value =
                    topic.description || "";

                document.getElementById("topic-script").value =
                    topic.script || "";

                document.getElementById("topic-order").value =
                    topic.sort_order || 1;

                statusSelect.value =
                    topic.status || "draft";

                currentAudioPath = topic.audio_path || "";
                currentPdfPath = topic.pdf_path || "";

                message.textContent =
                    "Editing: " + topic.title +
                    ". Select new files only if you want to replace them.";

                topicForm.scrollIntoView({
                    behavior: "smooth"
                });
            });

            // PUBLISH / UNPUBLISH BUTTON
            const statusButton = document.createElement("button");
            statusButton.type = "button";

            if (topic.status === "published") {
                statusButton.textContent = "Unpublish";
                statusButton.className = "unpublish-button";
            } else {
                statusButton.textContent = "Publish";
                statusButton.className = "publish-button";
            }

            statusButton.addEventListener("click", () => {
                changeTopicStatus(topic);
            });

            card.append(
                heading,
                status,
                editButton,
                statusButton
            );

            topicList.appendChild(card);
        });
    }

    // -------------------------------------------------
    // SAVE TOPIC
    // -------------------------------------------------

    topicForm.addEventListener("submit", async event => {
        event.preventDefault();

        const saveButton = topicForm.querySelector(
            'button[type="submit"]'
        );

        if (saveButton) saveButton.disabled = true;
        message.textContent = "Saving topic...";

        const uploadedPaths = [];

        try {
            if (!(await checkTeacher())) {
                throw new Error("Teacher permission is required.");
            }

            const id =
                document.getElementById("topic-id").value;

            const title =
                document.getElementById("topic-title").value.trim();

            const slug =
                document.getElementById("topic-slug").value.trim();

            const description =
                document.getElementById("topic-description").value.trim();

            const script =
                document.getElementById("topic-script").value.trim();

            const sortOrder =
                Number(document.getElementById("topic-order").value) || 1;

            const audioFile =
                document.getElementById("topic-audio").files[0];

            const pdfFile =
                document.getElementById("topic-pdf").files[0];

            const selectedStatus = statusSelect.value;

            if (!title || !slug || !script) {
                throw new Error(
                    "Please complete all required fields."
                );
            }

            if (!/^[a-z0-9-]+$/.test(slug)) {
                throw new Error(
                    "Slug must contain only lowercase letters, numbers and hyphens."
                );
            }

            const parsed = parseTranscript(script);

            if (parsed.sentences.length === 0) {
                throw new Error(
                    "No spoken lines found. Use the format Speaker: Sentence."
                );
            }

            let audioPath = currentAudioPath;
            let pdfPath = currentPdfPath;

            if (audioFile) {
                audioPath = await uploadFile(
                    "listening-audio",
                    audioFile,
                    slug
                );
                uploadedPaths.push({
                    bucket: "listening-audio",
                    path: audioPath
                });
            }

            if (!audioPath) {
                throw new Error("Please select an audio file.");
            }

            if (pdfFile) {
                pdfPath = await uploadFile(
                    "listening-pdf",
                    pdfFile,
                    slug
                );
                uploadedPaths.push({
                    bucket: "listening-pdf",
                    path: pdfPath
                });
            }

            const topicData = {
                title,
                slug,
                description,
                script,
                audio_path: audioPath,
                pdf_path: pdfPath || null,
                sort_order: sortOrder,
                status: selectedStatus
            };

            let topicId = id;
            let previousSentences = [];

            if (id) {
                // Backup existing sentences before replacing
                const { data: oldSentences, error: backupError } =
                    await supabaseClient
                        .from("sentences")
                        .select(
                            "sentence_order, sentence_text, part, speaker, conversation_no"
                        )
                        .eq("topic_id", id);

                if (backupError) throw backupError;
                previousSentences = oldSentences || [];

                const { error } = await supabaseClient
                    .from("topics")
                    .update(topicData)
                    .eq("id", id);

                if (error) throw error;

            } else {
                const { data, error } = await supabaseClient
                    .from("topics")
                    .insert(topicData)
                    .select("id")
                    .single();

                if (error) throw error;

                topicId = data.id;
            }

            // DELETE OLD SENTENCES
            const { error: deleteError } = await supabaseClient
                .from("sentences")
                .delete()
                .eq("topic_id", topicId);

            if (deleteError) throw deleteError;

            // INSERT NEW SENTENCES (with rollback if insert fails)
            const sentenceRows = parsed.sentences.map(item => ({
                topic_id: topicId,
                sentence_order: item.sentence_order,
                sentence_text: item.sentence_text,
                part: item.part,
                speaker: item.speaker
            }));

            const { error: insertError } = await supabaseClient
                .from("sentences")
                .insert(sentenceRows);

            if (insertError) {
                if (previousSentences.length > 0) {
                    const restoreRows = previousSentences.map(row => ({
                        topic_id: topicId,
                        ...row
                    }));
                    await supabaseClient
                        .from("sentences")
                        .insert(restoreRows);
                }
                throw insertError;
            }

            message.textContent =
                `Saved successfully! ${sentenceRows.length} sentences created. ` +
                `${parsed.ignoredLines} non-dialogue lines skipped. ` +
                `Status: ${selectedStatus}.`;

            // RESET FORM
            topicForm.reset();

            document.getElementById("topic-id").value = "";
            document.getElementById("topic-order").value = 1;

            statusSelect.value = "draft";

            currentAudioPath = "";
            currentPdfPath = "";

            await loadAdminTopics();

        } catch (error) {
            console.error("Save topic error:", error);

            // Clean up newly uploaded files if DB operation failed
            for (const item of uploadedPaths) {
                await supabaseClient.storage
                    .from(item.bucket)
                    .remove([item.path]);
            }

            message.textContent = "Error: " + error.message;

        } finally {
            if (saveButton) saveButton.disabled = false;
        }
    });

    // -------------------------------------------------
    // CLEAR FORM
    // -------------------------------------------------

    const resetFormButton = document.getElementById("reset-form");
    if (resetFormButton) {
        resetFormButton.addEventListener(
            "click",
            () => {
                topicForm.reset();

                document.getElementById("topic-id").value = "";
                document.getElementById("topic-order").value = 1;

                statusSelect.value = "draft";

                currentAudioPath = "";
                currentPdfPath = "";

                message.textContent = "Form cleared.";
            }
        );
    }

    // -------------------------------------------------
    // LOAD AFTER LOGIN
    // -------------------------------------------------

    document.addEventListener(
        "teacher-access-granted",
        () => {
            loadAdminTopics();
        }
    );

    loadAdminTopics();
});


/* =========================================
   FLOATING HEARTS - ALL WEBSITE PAGES
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {
    // Avoid duplicate effect layers
    if (document.querySelector(".floating-hearts-layer")) return;

    // Respect user reduced-motion preference
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    const heartLayer = document.createElement("div");
    heartLayer.className = "floating-hearts-layer";
    document.body.appendChild(heartLayer);

    const heartSymbols = ["♡", "♥", "💕", "💗", "💖"];

    function createFloatingHeart() {
        if (document.hidden) return;

        const heart = document.createElement("span");

        heart.className = "floating-heart";
        heart.textContent =
            heartSymbols[Math.floor(Math.random() * heartSymbols.length)];

        heart.style.left = Math.random() * 100 + "%";
        heart.style.setProperty(
            "--heart-size",
            (12 + Math.random() * 18) + "px"
        );
        heart.style.setProperty(
            "--heart-duration",
            (8 + Math.random() * 5) + "s"
        );

        heartLayer.appendChild(heart);

        heart.addEventListener("animationend", () => {
            heart.remove();
        });
    }

    // Create initial hearts on page load
    for (let i = 0; i < 12; i++) {
        setTimeout(createFloatingHeart, i * 150);
    }

    // Spawn a new heart every 0.25s while tab is visible
    setInterval(createFloatingHeart, 250);
});

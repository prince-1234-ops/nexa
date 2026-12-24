
document.addEventListener("DOMContentLoaded", () => {

    // BACK BUTTON
    const backButton = document.querySelector("[data-back]");

    if (backButton) {
        backButton.addEventListener("click", () => {
            let sameSite = false;

            try {
                sameSite = document.referrer &&
                    new URL(document.referrer).origin === location.origin;
            } catch (error) {}

            if (sameSite && history.length > 1) {
                history.back();
            } else {
                location.href =
                    document.body.dataset.backTarget || "info.html";
            }
        });
    }


// NEXA INFORMATION CENTER SEARCH

const search = document.querySelector("[data-guide-search]");

if (search) {
    const cards = Array.from(
        document.querySelectorAll("[data-guide-card]")
    );

    const empty = document.querySelector("[data-empty-search]");

    search.addEventListener("input", function() {

        const term = search.value.trim().toLowerCase();
        let visibleCount = 0;

        cards.forEach(card => {

            const searchableText = card.textContent.toLowerCase();

            const matches = searchableText.includes(term);

            // Hide or show the card
            card.classList.toggle("search-hidden", !matches);

            if (matches) {
                visibleCount++;
            }

        });

        // Show message when nothing matches
        if (empty) {
            empty.style.display =
                visibleCount === 0 ? "block" : "none";
        }

    });
}


    // AUTOMATIC FOOTER YEAR
    document.querySelectorAll("[data-year]").forEach(element => {
        element.textContent = new Date().getFullYear();
    });

    // ALL GUIDE CONTENT
    const pages = {

        "getting-started": {
            category: "GETTING STARTED",
            title: "Your first steps on NEXA",
            intro: "New to NEXA? This guide introduces the main areas of the platform and helps you get started.",
            section: "Getting started",
            steps: [
                ["Create your account", "Use the sign-up option to register, or log in using your existing account details."],
                ["Set up your profile", "Choose a profile photo and add the information you want people to see."],
                ["Explore Home", "Open Home to view posts, stories and updates from the platform."],
                ["Discover people", "Visit People to find accounts and connect with other users."],
                ["Start communicating", "Open Messages to view conversations and chat with people."]
            ],
            tip: "Use a strong, unique password and never share your login or verification codes."
        },

        "home": {
            category: "UNDERSTANDING HOME",
            title: "Your NEXA Home feed",
            intro: "Home brings updates together so you can catch up on posts and stories shared on NEXA.",
            section: "Understanding Home",
            steps: [
                ["Open Home", "After signing in, go to the Home page to view content available to your account."],
                ["Explore stories", "Look through the Stories area to see moments shared by other users."],
                ["Browse posts", "Scroll through posts containing updates, photos and other shared content."],
                ["Interact with content", "Use available likes and comments to engage respectfully."],
                ["Return for updates", "Visit Home again to check for new content."]
            ],
            tip: "If content does not appear, check your internet connection and refresh the page."
        },

        "post": {
            category: "CREATING POSTS",
            title: "Share something with your community",
            intro: "Posts allow you to share thoughts, updates and supported media with people on NEXA.",
            section: "How to create a post",
            steps: [
                ["Open the post composer", "On the Home page, find the control for creating a new post."],
                ["Write your message", "Enter the text you want to share. Make sure the message says what you intend."],
                ["Add a photograph or video", "Use the media option when available to attach a file you have permission to share."],
                ["Review your post", "Check the text and selected media before publishing."],
                ["Publish", "Use the Post or Publish button and check the Home feed to see your new post."]
            ],
            tip: "Only share photographs, videos and information that you have permission to publish."
        },

        "stories": {
            category: "STORIES",
            title: "Share moments that stand out",
            intro: "Stories provide a quick way to share photos and short updates with your NEXA audience.",
            section: "How to use Stories",
            steps: [
                ["Find the Stories area", "Open Home and look for the Stories row or story creation control."],
                ["Choose what to share", "Select a photograph or supported media from your device."],
                ["Add a caption", "Where available, include a short caption to give your story context."],
                ["Preview your story", "Check the image and caption before sharing."],
                ["Publish your story", "Use the Share or Publish control to make your story available."]
            ],
            tip: "Check who can view your story before sharing personal information."
        },

        "reels": {
            category: "REELS AND VIDEOS",
            title: "Discover short-form videos",
            intro: "NEXA Reels provides a dedicated experience for exploring video content.",
            section: "How to use Reels",
            steps: [
                ["Open Reels", "Use the Reels or Videos entry in NEXA."],
                ["Watch a video", "Select a video to play it."],
                ["Use playback controls", "Pause, resume or adjust playback using the controls provided."],
                ["Explore more videos", "Move through the available content and discover new videos."],
                ["Share responsibly", "Only upload videos you created or have permission to share."]
            ],
            tip: "If a video does not play, check your connection and try again."
        },

        "people": {
            category: "PEOPLE",
            title: "Build your NEXA connections",
            intro: "The People area helps you discover accounts and connect with people you know.",
            section: "Finding people",
            steps: [
                ["Open People", "Choose People from the main NEXA experience."],
                ["Search or browse", "Use the available search and discovery tools to find an account."],
                ["Review a profile", "Check the profile details before connecting."],
                ["Send a connection request", "Use the Add or Connect control when available."],
                ["Manage your connections", "Review your connections and use the privacy controls provided."]
            ],
            tip: "Only connect with people you recognise or trust. Never share passwords or verification codes."
        },

        "messages": {
            category: "MESSAGES",
            title: "Keep conversations in one place",
            intro: "Messages lets you communicate with people and take part in conversations on NEXA.",
            section: "Using Messages",
            steps: [
                ["Open Messages", "Go to the Messages area to see conversations available to your account."],
                ["Choose a conversation", "Select an existing conversation or use the new-message control."],
                ["Write your message", "Type the message you want to send."],
                ["Send your message", "Check the recipient and use the Send button."],
                ["Use group conversations", "When group messaging is available, open or create a group and review its members."]
            ],
            tip: "Be careful with unfamiliar links and files sent by people you do not know."
        },

        "profile": {
            category: "PROFILE AND SETTINGS",
            title: "Make NEXA work the way you want",
            intro: "Your profile represents you on NEXA. Settings help you manage your account and preferences.",
            section: "Profile and Settings",
            steps: [
                ["Open your profile", "Select your profile area to review the information displayed on your account."],
                ["Update your details", "Use the edit option to update your profile photo, name or description when available."],
                ["Review settings", "Open Settings to inspect account, privacy and notification options."],
                ["Protect your account", "Use a unique password and sign out when using a shared device."],
                ["Review your information", "Keep your profile details accurate and remove anything you no longer want to display."]
            ],
            tip: "Keep your verification codes private and review your privacy settings regularly."
        },

        "about": {
            category: "ABOUT NEXA",
            title: "A platform built around connection",
            intro: "NEXA is a social platform project bringing communication, sharing and discovery together in one experience.",
            section: "The NEXA vision",
            steps: [
                ["The idea", "NEXA aims to make it easier for people to connect, share moments and communicate in one place."],
                ["A connected experience", "The platform brings together Home, People, Messages, Profiles, Stories and video content."],
                ["Creativity and communication", "NEXA gives users ways to express themselves and interact with other people."],
                ["Built in Rwanda", "NEXA was created by Ishimwe Prince in Rwanda."],
                ["A project in progress", "The platform continues to develop as new ideas and improvements are introduced."]
            ],
            tip: "NEXA is an evolving project. Features and page layouts may change over time."
        }

    };

    // CREATE A GUIDE PAGE
    const pageKey = document.body.dataset.page;
    const content = document.getElementById("guide-content");

    function renderSteps(steps) {
        return steps.map((step, index) => `
            <div class="step">
                <span class="step-number">
                    ${String(index + 1).padStart(2, "0")}
                </span>
                <div>
                    <h3>${step[0]}</h3>
                    <p>${step[1]}</p>
                </div>
            </div>
        `).join("");
    }

    function renderStandardPage(page) {
        return `
            <section class="article-hero">
                <span class="eyebrow">
                    NEXA GUIDE / ${page.category}
                </span>

                <h1>${page.title}</h1>
                <p class="lead">${page.intro}</p>
            </section>

            <section class="article-layout">
                <div class="article-main">
                    <div class="article-card">
                        <h2>${page.section}</h2>
                        <div class="steps">
                            ${renderSteps(page.steps)}
                        </div>
                        <div class="tip">${page.tip}</div>
                    </div>

                    <div class="related">
                        <a href="info.html">All guides</a>
                        <a href="faq.html">Frequently asked questions</a>
                        <a href="contact.html">Contact NEXA</a>
                    </div>
                </div>
            </section>
        `;
    }

    // SPECIAL CREATOR PAGE
    function renderCreatorPage() {
        return `
            <section class="article-hero">
                <span class="eyebrow">NEXA / THE CREATOR</span>
                <h1>The person behind NEXA</h1>
                <p class="lead">
                    Meet Ishimwe Prince, founder and creator of NEXA.
                </p>
            </section>

            <section class="article-layout">
                <div class="article-main">

                    <div class="creator-profile article-card">
                        <div class="portrait">
                            <img
                                src="images/prince.jpeg"
                                alt="Ishimwe Prince"
                                onerror="this.style.display='none';
                                this.parentElement.textContent='IP';">
                        </div>

                        <div>
                            <span class="eyebrow">FOUNDER & CREATOR</span>
                            <h2 class="creator-name">Ishimwe Prince</h2>
                            <p class="lead">Developer · Rwanda 🇷🇼</p>

                            <p>
                                Hello! I'm Ishimwe Prince, the creator
                                of NEXA. I'm a young developer from
                                Rwanda with a vision of building a
                                social platform where people can
                                connect, share and communicate.
                            </p>

                            <p>
                                NEXA is a project that represents
                                creativity, determination and the
                                belief that meaningful ideas can
                                come from anywhere.
                            </p>
                        </div>
                    </div>

                    <div class="article-card">
                        <h2>Listen to the creator's story</h2>

                        <p>
                            Listen to the story in the creator's
                            own recorded voice.
                        </p>

                        <div class="audio-panel">
                            <p>
                                Add your natural voice recording
                                at audio/creator-story.mp3.
                            </p>

                            <audio controls preload="none">
                                <source src="audio/creator-story.mp3"
                                        type="audio/mpeg">
                            </audio>
                        </div>
                    </div>

                    <div class="article-card">
                        <h2>The story behind the project</h2>

                        <div class="steps">
                            ${renderSteps([
                                ["The creator", "Ishimwe Prince is the founder and creator of NEXA."],
                                ["The idea", "Build a social platform that brings people, communication and sharing together."],
                                ["The development", "NEXA is being developed step by step, with functionality and learning guiding its growth."],
                                ["The vision", "Create an experience that can grow and improve over time."]
                            ])}
                        </div>

                        <div class="tip">
                            NEXA was created in Rwanda, with a vision
                            to reach and connect people.
                        </div>
                    </div>

                    <a class="btn primary" href="contact.html">
                        Contact the creator →
                    </a>

                </div>
            </section>
        `;
    }

    // SPECIAL CONTACT PAGE
    function renderContactPage() {
        return `
            <section class="article-hero">
                <span class="eyebrow">NEXA / SUPPORT</span>
                <h1>Let's connect.</h1>
                <p class="lead">
                    Have a question, suggestion or idea?
                    Get in touch with the creator.
                </p>
            </section>

            <section class="article-layout">
                <div class="article-main">

                    <div class="contact-grid">

                        <div class="contact-method">
                            <span>✉</span>
                            <h3>Email</h3>
                            <p>
                                Send questions or suggestions
                                using the public contact address.
                            </p>
                            <a class="card-link"
                               href="mailto:YOUR_EMAIL@example.com">
                                Send an email →
                            </a>
                        </div>

                        <div class="contact-method">
                            <span>✧</span>
                            <h3>Feedback</h3>
                            <p>
                                Share ideas about how NEXA
                                could become better.
                            </p>
                            <a class="card-link"
                               href="mailto:YOUR_EMAIL@example.com?subject=NEXA%20Feedback">
                                Send feedback →
                            </a>
                        </div>

                    </div>

                    <div class="article-card">
                        <h2>Before contacting us</h2>

                        <div class="steps">
                            ${renderSteps([
                                ["Explain your question", "Describe clearly what you want to know or what happened."],
                                ["Share useful details", "Include only the information needed to understand your question."],
                                ["Protect your account", "Never send your password or verification code to anyone."]
                            ])}
                        </div>

                        <div class="tip">
                            Replace YOUR_EMAIL@example.com in this
                            file with your real public contact email.
                        </div>
                    </div>

                </div>
            </section>
        `;
    }

    // SPECIAL FAQ PAGE
    function renderFAQPage() {
        const questions = [
            ["What is NEXA?", "NEXA is a social platform project created to bring people together through communication and sharing."],
            ["Who created NEXA?", "NEXA was created by Ishimwe Prince from Rwanda."],
            ["How do I create an account?", "Open the NEXA sign-up page and follow the registration instructions."],
            ["How do I create a post?", "Open Home, find the post composer, enter your content and publish it."],
            ["Where can I find my conversations?", "Open the Messages area to view the conversations available to your account."],
            ["How can I contact the creator?", "Visit the Contact and Support page for the public contact details."],
            ["Why does a feature look different?", "NEXA is an evolving project. The interface and features may change as updates are made."]
        ];

        return `
            <section class="article-hero">
                <span class="eyebrow">NEXA / HELP CENTER</span>
                <h1>Frequently asked questions</h1>
                <p class="lead">
                    Find quick answers to common questions about NEXA.
                </p>
            </section>

            <section class="article-layout">
                <div class="article-main">
                    <div class="article-card faq">

                        ${questions.map(question => `
                            <details>
                                <summary>${question[0]}</summary>
                                <p>${question[1]}</p>
                            </details>
                        `).join("")}

                    </div>
                </div>
            </section>
        `;
    }

    if (content && pageKey) {
        if (pageKey === "creator") {
            content.innerHTML = renderCreatorPage();
        } else if (pageKey === "contact") {
            content.innerHTML = renderContactPage();
        } else if (pageKey === "faq") {
            content.innerHTML = renderFAQPage();
        } else if (pages[pageKey]) {
            content.innerHTML = renderStandardPage(pages[pageKey]);
        } else {
            content.innerHTML = `
                <section class="article-card">
                    <h2>Page not found</h2>
                    <p>This NEXA guide could not be found.</p>
                    <a href="info.html" class="btn primary">
                        Return to Information Center
                    </a>
                </section>
            `;
        }
    }

});

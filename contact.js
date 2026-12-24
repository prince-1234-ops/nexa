
const contactForm = document.getElementById("contactForm");
const sendButton = document.getElementById("sendButton");
const sendText = document.getElementById("sendText");
const formStatus = document.getElementById("formStatus");

const NEXA_EMAIL = "frankbagiraneza@gmail.com";

contactForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    if (!contactForm.reportValidity()) {
        return;
    }

    // Prevent multiple submissions.
    if (sendButton.disabled) return;

    const formData = new FormData(contactForm);

    // Spam trap: silently reject suspicious submissions.
    if (formData.get("_honey")) {
        return;
    }

    const name = formData.get("name").trim();
    const email = formData.get("email").trim();
    const subject = formData.get("subject").trim();
    const message = formData.get("message").trim();

    if (!name || !email || !subject || !message) {
        formStatus.textContent =
            "Please complete all the fields.";

        formStatus.style.color = "#ff8585";
        return;
    }

    // Prepare the information for the email service.
    const submission = {
        name: name,
        email: email,
        subject: subject,
        message: message,
        _replyto: email,
        _subject: "NEXA Feedback: " + subject,
        _template: "table",
        _honey: ""
    };

    // Show loading state.
    sendButton.disabled = true;
    sendText.textContent = "Sending...";

    formStatus.textContent =
        "Sending your message...";

    formStatus.style.color = "#8dccff";

    try {

        const response = await fetch(
            "https://formsubmit.co/ajax/" +
            encodeURIComponent(NEXA_EMAIL),
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },

                body: JSON.stringify(submission)
            }
        );

        const result = await response.json();

        if (!response.ok || result.success === false ||
            result.success === "false") {

            throw new Error(
                result.message || "Message delivery failed."
            );
        }

        // Successful submission.
        formStatus.textContent =
            "✓ Your message has been sent successfully. Thank you for helping improve NEXA!";

        formStatus.style.color = "#55dfa5";

        contactForm.reset();

    } catch (error) {

        console.error("NEXA contact error:", error);

        formStatus.textContent =
            "Sorry, your message could not be sent. Please check your internet connection and try again.";

        formStatus.style.color = "#ff8585";

    } finally {

        sendButton.disabled = false;
        sendText.textContent = "Send Message";

    }

});

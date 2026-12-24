
const contactForm = document.getElementById("contactForm");
const sendButton = document.getElementById("sendButton");
const sendText = document.getElementById("sendText");
const formStatus = document.getElementById("formStatus");

const NEXA_EMAIL = "frankbagiraneza@gmail.com";

contactForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!contactForm.reportValidity()) return;
    if (sendButton.disabled) return;

    const name = document.getElementById("senderName").value.trim();
    const email = document.getElementById("senderEmail").value.trim();
    const subject = document.getElementById("subject").value.trim();
    const message = document.getElementById("message").value.trim();

    if (!name || !email || !subject || !message) {
        formStatus.textContent = "Please complete every field.";
        formStatus.style.color = "#ff8585";
        return;
    }

    const submission = {
        name: name,
        email: email,
        subject: subject,
        message: message,
        _replyto: email,
        _subject: "NEXA Feedback: " + subject,
        _template: "table"
    };

    sendButton.disabled = true;
    sendText.textContent = "Sending...";
    formStatus.textContent = "Sending your message...";
    formStatus.style.color = "#8dccff";

    try {
        // IMPORTANT: Keep the email address unencoded.
        const response = await fetch(
            "https://formsubmit.co/ajax/" + NEXA_EMAIL,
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

        console.log("NEXA email service response:", result);

        // FormSubmit may return success as a string.
        if (!response.ok ||
            result.success !== true &&
            result.success !== "true") {

            throw new Error(
                result.message || "The email service rejected the message."
            );
        }

        formStatus.textContent =
            "✓ Message successfully submitted! Thank you for contacting NEXA.";

        formStatus.style.color = "#55dfa5";

        contactForm.reset();

    } catch (error) {
        console.error("NEXA contact form error:", error);

        formStatus.textContent =
            "Message not sent: " + error.message;

        formStatus.style.color = "#ff8585";

    } finally {
        sendButton.disabled = false;
        sendText.textContent = "Send Message";
    }
});


const contactForm = document.getElementById("contactForm");
const sendButton = document.getElementById("sendButton");
const sendText = document.getElementById("sendText");
const formStatus = document.getElementById("formStatus");

const FORMSPREE_ENDPOINT =
    "https://formspree.io/f/mzegybag";

contactForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    if (!contactForm.reportValidity()) return;
    if (sendButton.disabled) return;

    const formData = new FormData(contactForm);

    const name = formData.get("name")?.trim();
    const email = formData.get("email")?.trim();
    const subject = formData.get("subject")?.trim();
    const message = formData.get("message")?.trim();

    if (!name || !email || !subject || !message) {
        formStatus.textContent = "Please complete all fields.";
        return;
    }

    // Set the email subject received by the creator.
    formData.set("_subject", "NEXA Feedback: " + subject);

    sendButton.disabled = true;
    sendText.textContent = "Sending...";

    formStatus.textContent = "Sending your message...";
    formStatus.style.color = "#8dccff";

    try {

        const response = await fetch(FORMSPREE_ENDPOINT, {
            method: "POST",
            body: formData,
            headers: {
                "Accept": "application/json"
            }
        });

        let result = {};

        try {
            result = await response.json();
        } catch {
            throw new Error("The email service returned an unreadable response.");
        }

        if (!response.ok) {

            const errorMessage = result.errors
                ? result.errors.map(error => error.message).join(", ")
                : result.error || "Submission failed.";

            throw new Error(errorMessage);
        }

        // SUCCESS
        formStatus.textContent =
            "✓ Your message has been sent successfully! Thank you for helping improve NEXA.";

        formStatus.style.color = "#55dfa5";

        contactForm.reset();

    } catch (error) {

        console.error("NEXA Formspree Error:", error);

        formStatus.textContent =
            "Message not sent: " + error.message;

        formStatus.style.color = "#ff8585";

    } finally {

        sendButton.disabled = false;
        sendText.textContent = "Send Message";

    }

});

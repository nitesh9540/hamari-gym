import { db } from "./firebase";
import {
  collection,
  addDoc,
  serverTimestamp
} from "firebase/firestore";

export function renderPublicRegistration(app) {
  app.innerHTML = `
    <div class="public-registration">
      <div class="registration-card">

        <div class="registration-logo">GF</div>

        <h1>GOLD FITNESS</h1>
        <p class="registration-subtitle">START YOUR FITNESS JOURNEY</p>

        <div class="registration-line"></div>

        <h2>Member Registration</h2>
        <p class="registration-description">
          Fill in your details to join our gym.
        </p>

        <form id="publicRegistrationForm">

          <label>Full Name</label>
          <input name="name" type="text"
            placeholder="Enter your full name"
            required maxlength="80">

          <label>Mobile Number</label>
          <input name="phone" type="tel"
            placeholder="10 digit mobile number"
            pattern="[0-9]{10}" maxlength="10" required>

          <label>Age</label>
          <input name="age" type="number"
            placeholder="Enter your age"
            min="13" max="100" required>

          <label>Membership Plan</label>
          <select name="plan" required>
            <option value="">Choose your membership</option>
            <option value="Monthly - ₹500">Monthly - ₹500</option>
            <option value="3 Months - ₹1300">3 Months - ₹1300</option>
          </select>

          <label>Address (Optional)</label>
          <textarea name="address"
            placeholder="Enter your address"
            maxlength="250"></textarea>

          <label class="consent-label">
            <input type="checkbox" name="consent" required>
            I confirm that I am 18 or older, or have permission
            from my parent or guardian.
          </label>

          <button type="submit" id="registrationSubmit">
            SUBMIT REGISTRATION
          </button>

          <div id="registrationMessage" role="status"></div>

        </form>

        <div class="registration-footer">
          POWER • STRENGTH • FITNESS
        </div>

      </div>
    </div>
  `;

  const form = document.getElementById("publicRegistrationForm");
  const message = document.getElementById("registrationMessage");
  const button = document.getElementById("registrationSubmit");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    message.textContent = "";
    message.className = "";

    const data = new FormData(form);

    const registration = {
      name: String(data.get("name") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      age: Number(data.get("age")),
      plan: String(data.get("plan") || ""),
      address: String(data.get("address") || "").trim(),
      status: "pending",
      createdAt: serverTimestamp()
    };

    if (!/^[0-9]{10}$/.test(registration.phone)) {
      message.textContent = "Please enter a valid 10-digit mobile number.";
      message.className = "error-message";
      return;
    }

    if (
      !Number.isInteger(registration.age) ||
      registration.age < 13 ||
      registration.age > 100
    ) {
      message.textContent = "Please enter a valid age.";
      message.className = "error-message";
      return;
    }

    if (!form.elements.consent.checked) {
      message.textContent = "Please confirm the parent/guardian permission.";
      message.className = "error-message";
      return;
    }

    try {
      button.disabled = true;
      button.textContent = "SUBMITTING...";

      await addDoc(
        collection(db, "publicRegistrations"),
        registration
      );

      form.reset();

      message.textContent =
        "Registration submitted successfully! Please wait for approval.";

      message.className = "success-message";

    } catch (error) {
      console.error("Registration Error:", error);

      message.textContent =
        "Error: " + error.code + " — " + error.message;

      message.className = "error-message";

    } finally {
      button.disabled = false;
      button.textContent = "SUBMIT REGISTRATION";
    }
  });
}
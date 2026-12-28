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
        <h1>GOLD FITNESS</h1>
        <p>Gym Membership Registration</p>

        <form id="publicRegistrationForm">

          <label>Full Name</label>
          <input name="name" type="text" placeholder="Enter your name" required maxlength="80">

          <label>Mobile Number</label>
          <input name="phone" type="tel" placeholder="Enter mobile number" pattern="[0-9]{10}" required>

          <label>Age</label>
          <input name="age" type="number" min="13" max="100" required>

          <label>Membership Plan</label>
          <select name="plan" required>
            <option value="">Select Plan</option>
            <option value="Monthly - ₹500">Monthly - ₹500</option>
            <option value="3 Months - ₹1300">3 Months - ₹1300</option>
          </select>

          <label>Address (Optional)</label>
          <textarea name="address" maxlength="250" placeholder="Enter your address"></textarea>

          <button type="submit">Submit Registration</button>

          <p id="registrationMessage"></p>
        </form>
      </div>
    </div>
  `;

  const form = document.getElementById("publicRegistrationForm");
  const message = document.getElementById("registrationMessage");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = form.querySelector("button");
    const data = new FormData(form);

    const registration = {
      name: String(data.get("name")).trim(),
      phone: String(data.get("phone")).trim(),
      age: Number(data.get("age")),
      plan: String(data.get("plan")),
      address: String(data.get("address") || "").trim(),
      status: "pending",
      createdAt: serverTimestamp()
    };

    if (!/^[0-9]{10}$/.test(registration.phone)) {
      message.textContent = "Please enter a valid 10-digit mobile number.";
      return;
    }

    try {
      button.disabled = true;
      button.textContent = "Submitting...";

      await addDoc(
        collection(db, "publicRegistrations"),
        registration
      );

      form.reset();
      message.textContent = "Registration submitted successfully! Please wait for gym approval.";
    } catch (error) {
      console.error(error);
      message.textContent = "Registration failed. Please try again.";
    } finally {
      button.disabled = false;
      button.textContent = "Submit Registration";
    }
  });
}
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail
} from "firebase/auth";

import { auth, authReady } from "./firebase.js";

export function renderAuth(app, onLogin) {
  app.innerHTML = `
    <div class="auth-container">

      <div class="auth-bg-circle circle-one"></div>
      <div class="auth-bg-circle circle-two"></div>

      <div class="auth-box">

        <div class="auth-logo">
          <div class="logo-icon">🏋️</div>
          <h1>GOLD <span>FITNESS</span></h1>
          <div class="logo-line"></div>
        </div>

        <div class="auth-heading">
          <h2 id="authTitle">Welcome Back!</h2>
          <p id="authSubtitle">
            Welcome to your fitness journey
          </p>
        </div>

        <form id="authForm">

          <div class="input-group">
            <label>Email Address</label>
            <div class="input-wrapper">
              <span>✉</span>
              <input
                type="email"
                id="email"
                placeholder="Enter your email"
                required
              >
            </div>
          </div>

          <div class="input-group">
            <label>Password</label>
            <div class="input-wrapper">
              <span>🔒</span>
              <input
                type="password"
                id="password"
                placeholder="Enter your password"
                required
              >

              <button
                type="button"
                id="togglePassword"
                class="show-password"
              >
                SHOW
              </button>
            </div>
          </div>

          <button type="submit" id="authSubmit" class="auth-submit">
            <span id="submitText">LOGIN</span>
            <span> → </span>
          </button>

        </form>

        <p id="authMessage" class="auth-message"></p>

        <button
          type="button"
          id="forgotPassword"
          class="forgot-btn"
        >
          Forgot Password?
        </button>

        <div class="auth-divider">
          <span></span>
          <p>OR</p>
          <span></span>
        </div>

        <div class="auth-footer">

          <p id="registerText">
            New to GOLD FITNESS?
          </p>

          <button
            type="button"
            id="showRegister"
            class="switch-btn"
          >
            CREATE ACCOUNT
          </button>

          <div id="backLogin" style="display:none">
            <p>Already have an account?</p>

            <button
              type="button"
              id="showLogin"
              class="switch-btn"
            >
              LOGIN HERE
            </button>
          </div>

        </div>

        <div class="auth-bottom">
          <span>●</span> STRONG BODY • STRONG MIND • STRONG LIFE
        </div>

      </div>
    </div>
  `;

  const form = app.querySelector("#authForm");
  const emailInput = app.querySelector("#email");
  const passwordInput = app.querySelector("#password");
  const message = app.querySelector("#authMessage");
  const title = app.querySelector("#authTitle");
  const subtitle = app.querySelector("#authSubtitle");
  const submit = app.querySelector("#authSubmit");
  const submitText = app.querySelector("#submitText");

  const togglePassword = app.querySelector("#togglePassword");
  const showRegister = app.querySelector("#showRegister");
  const showLogin = app.querySelector("#showLogin");
  const forgotPassword = app.querySelector("#forgotPassword");
  const backLogin = app.querySelector("#backLogin");
  const registerText = app.querySelector("#registerText");

  let mode = "login";

  togglePassword.onclick = () => {
    passwordInput.type =
      passwordInput.type === "password" ? "text" : "password";

    togglePassword.textContent =
      passwordInput.type === "password" ? "SHOW" : "HIDE";
  };

  showRegister.onclick = () => {
    mode = "register";

    title.textContent = "Create Account";
    subtitle.textContent = "Start your fitness journey today";
    submitText.textContent = "CREATE ACCOUNT";

    showRegister.style.display = "none";
    registerText.style.display = "none";
    forgotPassword.style.display = "none";
    backLogin.style.display = "block";

    message.textContent = "";
    passwordInput.value = "";
  };

  showLogin.onclick = () => {
    mode = "login";

    title.textContent = "Welcome Back!";
    subtitle.textContent = "Welcome to your fitness journey";
    submitText.textContent = "LOGIN";

    showRegister.style.display = "inline-block";
    registerText.style.display = "block";
    forgotPassword.style.display = "block";
    backLogin.style.display = "none";

    message.textContent = "";
    passwordInput.value = "";
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    message.className = "auth-message loading";
    message.textContent = "Please wait...";

    submit.disabled = true;

    try {
      await authReady;

      let result;

      if (mode === "register") {
        if (password.length < 6) {
          throw new Error(
            "Password must be at least 6 characters."
          );
        }

        result = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

      } else {
        result = await signInWithEmailAndPassword(
          auth,
          email,
          password
        );
      }

      message.className = "auth-message success";
      message.textContent = "Successfully logged in!";

      if (onLogin) {
        onLogin(result.user);
      }

    } catch (error) {

      const errors = {
        "auth/invalid-credential":
          "Email ya password galat hai.",

        "auth/email-already-in-use":
          "Ye email pehle se registered hai.",

        "auth/invalid-email":
          "Email address sahi nahi hai.",

        "auth/weak-password":
          "Password kam se kam 6 characters ka hona chahiye.",

        "auth/network-request-failed":
          "Internet connection check karo."
      };

      message.className = "auth-message error";
      message.textContent =
        errors[error.code] || error.message;

    } finally {
      submit.disabled = false;
    }
  });

  forgotPassword.onclick = async () => {
    const email = emailInput.value.trim();

    if (!email) {
      message.className = "auth-message error";
      message.textContent = "Please enter your email first.";
      return;
    }

    try {
      await authReady;

      await sendPasswordResetEmail(auth, email);

      message.className = "auth-message success";
      message.textContent = "Password reset email sent!";

    } catch (error) {
      message.className = "auth-message error";
      message.textContent = error.message;
    }
  };
}
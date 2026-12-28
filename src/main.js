import './style.css'
import QRCode from 'qrcode'
import * as XLSX from 'xlsx'
import { renderPublicRegistration } from "./public-registration.js";

import { auth, authReady, db } from './firebase.js'
import { renderAuth } from './auth.js'

import {
  onAuthStateChanged,
  signOut
} from 'firebase/auth'

import {
  doc,
  getDoc,
  setDoc
} from 'firebase/firestore'

// ===================================
// APP STATE
// ===================================

let members = []
let payments = []

let page = 'Dashboard'
let currentUser = null
let authChecked = false
let dataLoaded = false
let saving = false

const app = document.querySelector('#app')

// ===================================
// FIREBASE DATA REFERENCE
// ===================================

function userDataRef() {
  if (!currentUser) {
    throw new Error('Please login first.')
  }

  return doc(db, 'users', currentUser.uid, 'gymData', 'main')
}

// ===================================
// FIRESTORE LOAD
// ===================================

async function loadData() {
  if (!currentUser) return

  const snapshot = await getDoc(userDataRef())

  if (snapshot.exists()) {
    const data = snapshot.data()

    members = Array.isArray(data.members) ? data.members : []
    payments = Array.isArray(data.payments) ? data.payments : []

  } else {
    const oldMembers = JSON.parse(
      localStorage.getItem('gymMembers') || '[]'
    )

    const oldPayments = JSON.parse(
      localStorage.getItem('gymPayments') || '[]'
    )

    members = oldMembers
    payments = oldPayments

    await setDoc(userDataRef(), {
      members,
      payments,
      updatedAt: new Date().toISOString()
    })
  }

  dataLoaded = true
}

// ===================================
// FIRESTORE SAVE
// ===================================

async function saveData() {
  if (!currentUser) {
    throw new Error('Please login first.')
  }

  if (saving) {
    throw new Error('Please wait. Previous save is running.')
  }

  saving = true

  try {
    await setDoc(userDataRef(), {
      members,
      payments,
      updatedAt: new Date().toISOString()
    })

    localStorage.setItem('gymMembers', JSON.stringify(members))
    localStorage.setItem('gymPayments', JSON.stringify(payments))

  } finally {
    saving = false
  }
}

// ===================================
// HELPERS
// ===================================

function today() {
  const d = new Date()

  return new Date(
    d.getTime() - d.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 10)
}

function expiryDate(plan, joining = today()) {
  const date = new Date(`${joining}T12:00:00`)

  date.setMonth(
    date.getMonth() + (Number(plan) === 500 ? 1 : 3)
  )

  return date.toISOString().slice(0, 10)
}

function money(amount) {
  return '₹' + Number(amount || 0).toLocaleString('en-IN')
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c])
}

function activeMembers() {
  return members.filter(m => m.expiry >= today())
}

function paidAmount(member) {
  return payments
    .filter(p => Number(p.memberId) === Number(member.id))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0)
}

function balanceAmount(member) {
  return Math.max(
    0,
    Number(member.fee || 0) - paidAmount(member)
  )
}

function feeStatus(member) {
  if (balanceAmount(member) === 0) return 'Paid'

  return paidAmount(member) > 0 ? 'Partial' : 'Pending'
}

function pendingMembers() {
  return members.filter(m => balanceAmount(m) > 0)
}

// ===================================
// PUBLIC WEBSITE
// ===================================

function publicWebsite() {
  app.innerHTML = `
    <div class="public-site">

      <!-- NAVBAR -->

      <nav class="public-nav">

        <a href="#" class="public-logo">
          HAMARI <span>GYM</span>
        </a>

        <div class="public-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#facilities">Facilities</a>
          <a href="#plans">Plans</a>
          <a href="#contact">Contact</a>
        </div>

        <button class="gold-btn" id="adminLogin">
          Admin Login
        </button>

      </nav>

      <!-- HERO -->

      <section class="public-hero" id="home">

        <div class="public-hero-content">

          <p class="tag">WELCOME TO HAMARI GYM</p>

          <h1>
            BUILD YOUR<br>
            <span>STRONGER</span><br>
            FUTURE
          </h1>

          <p>
            Strong Body • Strong Mind • Strong Life
            <br>
            Start your fitness journey with Hamari Gym.
          </p>

          <a href="#plans" class="gold-btn">
            EXPLORE MEMBERSHIP
          </a>

        </div>

      </section>

      <!-- ABOUT -->

      <section class="public-about" id="about">

        <div class="public-heading">
          <span>WHO WE ARE</span>
          <h2>ABOUT HAMARI GYM</h2>
          <p>
            Your fitness journey starts here.
          </p>
        </div>

        <div class="about-text">
          Hamari Gym is focused on helping people build
          strength, improve fitness and develop healthy
          habits. Our goal is to provide a welcoming
          environment where members can work towards
          their fitness goals.
        </div>

      </section>

      <!-- FACILITIES -->

      <section class="facilities" id="facilities">

        <div class="public-heading">
          <span>WHAT WE OFFER</span>
          <h2>OUR FACILITIES</h2>
          <p>
            Everything you need for your fitness journey.
          </p>
        </div>

        <div class="facility-grid">

          <div class="facility-card">
            <div class="icon">🏋️</div>
            <h3>Strength Training</h3>
            <p>
              Build strength with a variety of
              gym training equipment.
            </p>
          </div>

          <div class="facility-card">
            <div class="icon">💪</div>
            <h3>Fitness Training</h3>
            <p>
              Work on your fitness with regular
              training sessions.
            </p>
          </div>

          <div class="facility-card">
            <div class="icon">🏃</div>
            <h3>Cardio Training</h3>
            <p>
              Include cardio activities in your
              fitness routine.
            </p>
          </div>

          <div class="facility-card">
            <div class="icon">🔥</div>
            <h3>Workout Space</h3>
            <p>
              A dedicated space to focus on
              your daily workout.
            </p>
          </div>

          <div class="facility-card">
            <div class="icon">🎯</div>
            <h3>Fitness Goals</h3>
            <p>
              Stay consistent and work towards
              your personal goals.
            </p>
          </div>

          <div class="facility-card">
            <div class="icon">🤝</div>
            <h3>Supportive Environment</h3>
            <p>
              Enjoy a positive and welcoming
              fitness environment.
            </p>
          </div>

        </div>

      </section>

      <!-- PLANS -->

      <section class="plans" id="plans">

        <div class="public-heading">
          <span>MEMBERSHIP</span>
          <h2>OUR MEMBERSHIP PLANS</h2>
          <p>
            Choose a membership plan to get started.
          </p>
        </div>

        <div class="plan-grid">

          <div class="plan-card">

            <h3>1 MONTH</h3>

            <h2>₹500</h2>

            <p>One Month Membership</p>

            <p>Gym Access</p>

            <a href="#contact" class="gold-btn">
              JOIN NOW
            </a>

          </div>

          <div class="plan-card featured-plan">

            <h3>3 MONTHS</h3>

            <h2>₹1300</h2>

            <p>Three Months Membership</p>

            <p>Gym Access</p>

            <a href="#contact" class="gold-btn">
              JOIN NOW
            </a>

          </div>

        </div>

      </section>

      <!-- CONTACT -->

      <section class="contact-section" id="contact">

        <div class="public-heading">
          <span>GET IN TOUCH</span>
          <h2>START YOUR FITNESS JOURNEY</h2>
        </div>

        <p>
          Want to join Hamari Gym?
          <br>
          Contact the gym staff for membership information.
        </p>

        <button class="gold-btn" id="contactAdmin">
          ADMIN LOGIN
        </button>

      </section>

      <!-- FOOTER -->

      <footer class="public-footer">

        <h3>
          HAMARI <span>GYM</span>
        </h3>

        <p>
          Strong Body • Strong Mind • Strong Life
        </p>

        <p>
          © ${new Date().getFullYear()} Hamari Gym.
          All Rights Reserved.
        </p>

      </footer>

    </div>
  `

  document.querySelector('#adminLogin').onclick = () => {
    location.hash = 'admin'
  }

  document.querySelector('#contactAdmin').onclick = () => {
    location.hash = 'admin'
  }

  // Smooth scrolling for website sections
  document.querySelectorAll('.public-links a').forEach(link => {
    link.addEventListener('click', event => {
      const target = document.querySelector(link.getAttribute('href'))

      if (target) {
        event.preventDefault()
        target.scrollIntoView({ behavior: 'smooth' })
      }
    })
  })
}

// ===================================
// ICONS
// ===================================

const icons = {
  dashboard: '▦',
  members: '♟',
  payments: '₹',
  pending: '◷',
  reports: '▤',
  qr: '▦',
  settings: '⚙'
}

function navIcon(item) {
  const map = {
    Dashboard: icons.dashboard,
    Members: icons.members,
    Payments: icons.payments,
    'Pending Fees': icons.pending,
    Reports: icons.reports,
    'QR Registration': icons.qr,
    Settings: icons.settings
  }

  return map[item] || '•'
}

// ===================================
// MAIN LAYOUT
// ===================================

function layout(content) {
  const menu = [
    'Dashboard',
    'Members',
    'Payments',
    'Pending Fees',
    'Reports',
    'QR Registration',
    'Settings'
  ]

  app.innerHTML = `
    <aside class="sidebar">

      <div class="brand-logo">
        <div class="brand-icon">🏋️</div>
        <h2>HAMARI GYM</h2>
        <h3>GOLD FITNESS</h3>
      </div>

      <p class="menu-title">MAIN MENU</p>

      <div class="menu-list">
        ${menu.map(item => `
          <button class="nav ${page === item ? 'active' : ''}"
            data-page="${item}">
            <span class="nav-icon">${navIcon(item)}</span>
            <span>${item}</span>
          </button>
        `).join('')}
      </div>

      <div class="sidebar-bottom">
        <span class="shield-icon">⬡</span>
        <span>Gym Management System</span>
      </div>

    </aside>

    <main class="main">

      <header class="top-header">

        <div class="header-title">
          <h1>${escapeHTML(page)}</h1>
          <p>Welcome to Hamari Gym Management</p>
          <div class="header-line"></div>
        </div>

        <div class="gold-brand">
          <div class="gold-brand-icon">🏋️</div>
          <h2>GOLD FITNESS</h2>
          <div class="gold-brand-line"></div>
          <p>FITNESS & STRENGTH</p>
        </div>

        <button id="logoutBtn" class="primary">
          Logout
        </button>

      </header>

      ${content}

    </main>
  `

  document.querySelectorAll('[data-page]').forEach(button => {
    button.addEventListener('click', () => {
      page = button.dataset.page
      render()
    })
  })

  document.querySelector('#logoutBtn').addEventListener(
    'click',
    async () => {
      try {
        await signOut(auth)
        location.hash = ''
      } catch (error) {
        alert(error.message)
      }
    }
  )
}

function statCard(icon, title, value) {
  return `
    <div class="card">
      <div class="stat-icon">${icon}</div>
      <div class="stat-info">
        <h3>${title}</h3>
        <h1>${value}</h1>
      </div>
    </div>
  `
}

// ===================================
// DASHBOARD
// ===================================

function dashboard() {
  const active = activeMembers().length
  const expired = members.length - active

  const collection = payments
    .filter(p => String(p.date || '').slice(0, 7) === today().slice(0, 7))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0)

  layout(`
    <section class="cards">
      ${statCard('♟', 'Total Members', members.length)}
      ${statCard('✓', 'Active Members', active)}
      ${statCard('◷', 'Expired Members', expired)}
      ${statCard('₹', 'This Month Collection', money(collection))}
    </section>

    <section class="panel">
      <h2>Quick Member Registration</h2>
      ${memberForm()}
    </section>

    <section class="panel">
      <div class="panel-heading">
        <h2>Recent Members</h2>
        <button class="view-all" id="viewMembers">View All</button>
      </div>

      ${memberTable(members.slice(-5).reverse())}
    </section>

    <section class="panel">
      <h2>Membership Expiry Alerts</h2>
      ${expiryAlerts()}
    </section>
  `)

  attachMemberForm()
  attachMemberActions()

  document.querySelector('#viewMembers').onclick = () => {
    page = 'Members'
    render()
  }
}

// ===================================
// MEMBER FORM
// ===================================

function memberForm(member = null) {
  const alreadyPaid = member ? paidAmount(member) : 0

  return `
    <form id="memberForm" class="form-grid">

      <input name="name"
        placeholder="Member Name"
        value="${escapeHTML(member?.name || '')}"
        required>

      <input name="phone"
        placeholder="Mobile Number"
        value="${escapeHTML(member?.phone || '')}"
        required>

      <select name="plan" required>
        <option value="500"
          ${Number(member?.fee || 500) === 500 ? 'selected' : ''}>
          1 Month - ₹500
        </option>

        <option value="1300"
          ${Number(member?.fee) === 1300 ? 'selected' : ''}>
          3 Months - ₹1300
        </option>
      </select>

      <input name="paid"
        type="number"
        min="${alreadyPaid}"
        max="${member?.fee || 1300}"
        value="${alreadyPaid}"
        placeholder="Paid Amount"
        required>

      <input name="joining"
        type="date"
        value="${member?.joining || today()}"
        required>

      <button class="primary" type="submit">
        ${member ? 'Update Member' : 'Save Member'}
      </button>

    </form>
  `
}

function attachMemberForm(editId = null) {
  const form = document.querySelector('#memberForm')

  if (!form) return

  form.addEventListener('submit', async event => {
    event.preventDefault()

    const button = form.querySelector('button[type="submit"]')
    button.disabled = true

    try {
      const data = new FormData(form)

      const fee = Number(data.get('plan'))
      const paid = Number(data.get('paid'))
      const joining = data.get('joining')

      if (![500, 1300].includes(fee)) {
        throw new Error('Invalid membership plan.')
      }

      if (!Number.isFinite(paid) || paid < 0 || paid > fee) {
        throw new Error('Paid amount must be between ₹0 and plan fee.')
      }

      const oldMember = editId
        ? members.find(m => Number(m.id) === Number(editId))
        : null

      if (editId && !oldMember) {
        throw new Error('Member not found.')
      }

      const existingPaid = oldMember ? paidAmount(oldMember) : 0

      if (editId && paid < existingPaid) {
        throw new Error('Already recorded payment ko kam nahi kar sakte.')
      }

      const record = {
        id: editId ? Number(editId) : Date.now(),
        name: data.get('name').trim(),
        phone: data.get('phone').trim(),
        fee,
        joining,
        expiry: expiryDate(fee, joining)
      }

      if (editId) {
        members = members.map(m =>
          Number(m.id) === Number(editId) ? record : m
        )
      } else {
        members.push(record)
      }

      const extraPayment = paid - existingPaid

      if (extraPayment > 0) {
        payments.push({
          id: Date.now(),
          memberId: record.id,
          name: record.name,
          amount: extraPayment,
          date: joining,
          note: 'Membership Registration'
        })
      }

      await saveData()

      alert('Member saved successfully!')

      if (editId) page = 'Members'

      render()

    } catch (error) {
      alert('Save error: ' + error.message)
    } finally {
      button.disabled = false
    }
  })
}

// ===================================
// MEMBER TABLE
// ===================================

function memberTable(list) {
  if (!list.length) {
    return '<p class="empty">No members found.</p>'
  }

  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Mobile</th>
            <th>Plan</th>
            <th>Paid</th>
            <th>Due</th>
            <th>Expiry</th>
            <th>Membership</th>
            <th>Fee Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          ${list.map(m => `
            <tr>
              <td>${escapeHTML(m.name)}</td>
              <td>${escapeHTML(m.phone)}</td>
              <td>${money(m.fee)}</td>
              <td>${money(paidAmount(m))}</td>
              <td>${money(balanceAmount(m))}</td>
              <td>${escapeHTML(m.expiry || '-')}</td>

              <td>
                <span class="badge ${m.expiry >= today() ? 'green' : 'red'}">
                  ${m.expiry >= today() ? 'Active' : 'Expired'}
                </span>
              </td>

              <td>
                <span class="badge ${feeStatus(m) === 'Paid' ? 'green' : 'red'}">
                  ${feeStatus(m)}
                </span>
              </td>

              <td>
                <button class="small" data-edit="${m.id}">Edit</button>
                <button class="small danger" data-delete="${m.id}">Delete</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `
}

function attachMemberActions() {
  document.querySelectorAll('[data-delete]').forEach(button => {
    button.onclick = async () => {
      const id = Number(button.dataset.delete)

      if (!confirm('Delete this member and payment history?')) return

      try {
        const oldMembers = members
        const oldPayments = payments

        members = members.filter(m => Number(m.id) !== id)
        payments = payments.filter(p => Number(p.memberId) !== id)

        try {
          await saveData()
        } catch (error) {
          members = oldMembers
          payments = oldPayments
          throw error
        }

        render()

      } catch (error) {
        alert(error.message)
      }
    }
  })

  document.querySelectorAll('[data-edit]').forEach(button => {
    button.onclick = () => {
      const id = Number(button.dataset.edit)

      const member = members.find(m => Number(m.id) === id)

      if (!member) return

      page = 'Edit Member'

      layout(`
        <section class="panel">
          <h2>Edit Member</h2>
          ${memberForm(member)}
        </section>
      `)

      attachMemberForm(id)
    }
  })
}

// ===================================
// EXPIRY ALERTS
// ===================================

function expiryAlerts() {
  const soon = members.filter(m => {
    const days = (
      new Date(`${m.expiry}T12:00:00`) -
      new Date(`${today()}T12:00:00`)
    ) / 86400000

    return days >= 0 && days <= 7
  })

  if (!soon.length) {
    return '<p class="empty">No upcoming expiries in the next 7 days.</p>'
  }

  return soon.map(m => `
    <p class="alert">
      ⚠️ ${escapeHTML(m.name)} — Expires on ${escapeHTML(m.expiry)}
    </p>
  `).join('')
}

// ===================================
// MEMBERS PAGE
// ===================================

function membersPage() {
  layout(`
    <section class="panel">
      <h2>Add New Member</h2>
      ${memberForm()}
    </section>

    <section class="panel">
      <h2>All Members</h2>

      <input id="search"
        placeholder="Search by name or mobile number">

      <div id="memberList">
        ${memberTable(members)}
      </div>
    </section>
  `)

  attachMemberForm()
  attachMemberActions()

  document.querySelector('#search').addEventListener('input', event => {
    const q = event.target.value.toLowerCase()

    const filtered = members.filter(m =>
      String(m.name).toLowerCase().includes(q) ||
      String(m.phone).includes(q)
    )

    document.querySelector('#memberList').innerHTML = memberTable(filtered)

    attachMemberActions()
  })
}

// ===================================
// PAYMENT TABLE
// ===================================

function paymentTable() {
  if (!payments.length) {
    return '<p class="empty">No payments recorded.</p>'
  }

  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Member</th>
            <th>Amount</th>
            <th>Note</th>
            <th>Receipt</th>
          </tr>
        </thead>

        <tbody>
          ${[...payments].reverse().map(p => `
            <tr>
              <td>${escapeHTML(p.date)}</td>
              <td>${escapeHTML(p.name)}</td>
              <td>${money(p.amount)}</td>
              <td>${escapeHTML(p.note || '-')}</td>
              <td>
                <button class="small" data-receipt="${p.id}">Print</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `
}

// ===================================
// PAYMENTS PAGE
// ===================================

function paymentsPage() {
  layout(`
    <section class="panel">
      <h2>Record New Payment</h2>

      <form id="paymentForm" class="form-grid">
        <select name="member" required>
          <option value="">Select Member</option>

          ${members.map(m => `
            <option value="${m.id}">
              ${escapeHTML(m.name)} — Due: ${money(balanceAmount(m))}
            </option>
          `).join('')}
        </select>

        <input name="amount"
          type="number"
          placeholder="Amount in ₹"
          min="1"
          required>

        <input name="date"
          type="date"
          value="${today()}"
          required>

        <input name="note" placeholder="Payment Note">

        <button class="primary" type="submit">Save Payment</button>
      </form>
    </section>

    <section class="panel">
      <h2>Payment History</h2>
      ${paymentTable()}
    </section>
  `)

  document.querySelector('#paymentForm').addEventListener('submit', async e => {
    e.preventDefault()

    const form = e.target
    const button = form.querySelector('button[type="submit"]')
    button.disabled = true

    try {
      const data = new FormData(form)

      const member = members.find(m =>
        Number(m.id) === Number(data.get('member'))
      )

      if (!member) throw new Error('Please select a member.')

      const amount = Number(data.get('amount'))
      const due = balanceAmount(member)

      if (amount <= 0 || !Number.isFinite(amount)) {
        throw new Error('Enter a valid payment amount.')
      }

      if (due === 0) throw new Error('Fees already fully paid.')

      if (amount > due) {
        throw new Error(`Pending fees are ${money(due)}.`)
      }

      payments.push({
        id: Date.now(),
        memberId: member.id,
        name: member.name,
        amount,
        date: data.get('date'),
        note: data.get('note')
      })

      await saveData()

      alert('Payment saved successfully!')
      render()

    } catch (error) {
      alert('Payment error: ' + error.message)
    } finally {
      button.disabled = false
    }
  })
}

// ===================================
// PENDING FEES
// ===================================

function pendingFeesPage() {
  const list = pendingMembers()

  const totalDue = list.reduce(
    (s, m) => s + balanceAmount(m), 0
  )

  const totalPaid = members.reduce(
    (s, m) => s + paidAmount(m), 0
  )

  layout(`
    <section class="cards">
      ${statCard('♟', 'Members with Due', list.length)}
      ${statCard('₹', 'Total Pending Fees', money(totalDue))}
      ${statCard('✓', 'Total Fees Collected', money(totalPaid))}
    </section>

    <section class="panel">
      <h2>Pending Fees List</h2>

      ${list.length ? `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Mobile</th>
                <th>Total Fees</th>
                <th>Paid</th>
                <th>Remaining</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              ${list.map(m => `
                <tr>
                  <td>${escapeHTML(m.name)}</td>
                  <td>${escapeHTML(m.phone)}</td>
                  <td>${money(m.fee)}</td>
                  <td>${money(paidAmount(m))}</td>
                  <td><b>${money(balanceAmount(m))}</b></td>
                  <td><span class="badge red">${feeStatus(m)}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '<p class="empty">Abhi kisi member ki fees pending nahi hai.</p>'}

      <button class="primary" id="printPending">Print Pending Fees</button>
    </section>
  `)

  document.querySelector('#printPending').onclick = () => window.print()
}

// ===================================
// EXCEL EXPORT
// ===================================

function exportMembersExcel() {
  const data = members.map(m => ({
    Name: m.name,
    Mobile: m.phone,
    TotalFees: Number(m.fee),
    PaidAmount: paidAmount(m),
    RemainingFees: balanceAmount(m),
    FeeStatus: feeStatus(m),
    JoiningDate: m.joining,
    ExpiryDate: m.expiry
  }))

  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Members')

  XLSX.writeFile(workbook, 'Hamari-Gym-Members.xlsx')
}

// ===================================
// REPORTS
// ===================================

function reportsPage() {
  const total = payments.reduce(
    (s, p) => s + Number(p.amount || 0), 0
  )

  const month = payments
    .filter(p => String(p.date || '').slice(0, 7) === today().slice(0, 7))
    .reduce((s, p) => s + Number(p.amount || 0), 0)

  const due = pendingMembers().reduce(
    (s, m) => s + balanceAmount(m), 0
  )

  layout(`
    <section class="cards">
      ${statCard('₹', 'Total Collection', money(total))}
      ${statCard('₹', 'This Month', money(month))}
      ${statCard('▤', 'Total Payments', payments.length)}
      ${statCard('♟', 'Total Members', members.length)}
    </section>

    <section class="panel">
      <h2>Collection Report</h2>

      <p><b>Total Pending Fees: ${money(due)}</b></p>

      ${paymentTable()}

      <button class="primary" id="printReport">Print Report</button>
      <button class="primary" id="exportExcel">Download Excel</button>
    </section>
  `)

  document.querySelector('#printReport').onclick = () => window.print()
  document.querySelector('#exportExcel').onclick = exportMembersExcel
}

// ===================================
// QR REGISTRATION
// ===================================

async function qrPage() {
  layout(`
    <section class="panel qr-panel">
      <h2>Member Registration QR Code</h2>
      <p>Scan this QR code to open the public gym website.</p>
      <div id="qrBox">Generating QR Code...</div>
    </section>
  `)

  try {
    const url = location.origin + "/#register";

    const image = await QRCode.toDataURL(url, {
      width: 260,
      margin: 2
    })

    const box = document.querySelector('#qrBox')

    if (box) {
      box.innerHTML = `<img src="${image}" alt="Gym Website QR Code">`
    }

  } catch (error) {
    console.error(error)

    const box = document.querySelector('#qrBox')

    if (box) box.textContent = 'QR Code generate nahi hua.'
  }
}

// ===================================
// SETTINGS
// ===================================

async function settingsPage() {
  layout(`
    <section class="panel">
      <h2>Gym Settings</h2>
      <p><b>Gym Name:</b> Hamari Gym - Gold Fitness</p>
      <p><b>1 Month Membership:</b> ₹500</p>
      <p><b>3 Months Membership:</b> ₹1,300</p>
    </section>

    <section class="panel">
      <h2>Website QR Code</h2>
      <p>Scan this QR to visit Hamari Gym website.</p>

      <div id="websiteQRBox">
        Generating Website QR...
      </div>

      <p>
        <b>Website:</b>
        https://hamari-gym.vercel.app/
      </p>

      <button class="primary" id="downloadWebsiteQR">
        Download Website QR
      </button>

      <button class="primary" id="printWebsiteQR">
        Print QR
      </button>

      <button class="primary" id="copyWebsiteLink">
        Copy Website Link
      </button>
    </section>

    <section class="panel">
      <h2>Backup & Data</h2>

      <button class="primary" id="backup">Download Backup</button>
      <button class="danger" id="clearData">Clear All Data</button>
    </section>
  `)

  const websiteURL = 'https://hamari-gym.vercel.app/';

  let qrImage = '';

  try {
    qrImage = await QRCode.toDataURL(websiteURL, {
      width: 300,
      margin: 2
    });

    document.querySelector('#websiteQRBox').innerHTML = `
      <div style="text-align:center;padding:20px">
        <img
          src="${qrImage}"
          alt="Hamari Gym Website QR"
          style="width:260px;max-width:100%;background:white;padding:10px;border-radius:10px"
        >
        <h3>HAMARI GYM WEBSITE</h3>
      </div>
    `;

  } catch (error) {
    document.querySelector('#websiteQRBox').textContent =
      'QR Error: ' + error.message;
  }

  document.querySelector('#downloadWebsiteQR').onclick = () => {
    if (!qrImage) return;

    const a = document.createElement('a');
    a.href = qrImage;
    a.download = 'Hamari-Gym-Website-QR.png';
    a.click();
  };

  document.querySelector('#printWebsiteQR').onclick = () => {
    if (!qrImage) return;

    const win = window.open('', '_blank');

    if (!win) {
      alert('Please allow pop-ups.');
      return;
    }

    win.document.write(`
      <html>
        <head><title>Hamari Gym QR</title></head>
        <body style="text-align:center;font-family:Arial;padding:30px">
          <h1>HAMARI GYM - GOLD FITNESS</h1>
          <img src="${qrImage}" style="width:300px">
          <p>Scan to visit our website</p>
          <p>${websiteURL}</p>
        </body>
      </html>
    `);

    win.document.close();
    win.onload = () => win.print();
  };

  document.querySelector('#copyWebsiteLink').onclick = async () => {
    try {
      await navigator.clipboard.writeText(websiteURL);
      alert('Website link copied!');
    } catch {
      alert('Please copy this link: ' + websiteURL);
    }
  };

  document.querySelector('#backup').onclick = () => {
    const blob = new Blob(
      [JSON.stringify({ members, payments }, null, 2)],
      { type: 'application/json' }
    );

    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'hamari-gym-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  document.querySelector('#clearData').onclick = async () => {
    if (!confirm('Are you sure? This will delete all cloud gym data.')) {
      return;
    }

    const oldMembers = members;
    const oldPayments = payments;

    members = [];
    payments = [];

    try {
      await saveData();
      render();
    } catch (error) {
      members = oldMembers;
      payments = oldPayments;
      alert(error.message);
    }
  };
}

// ===================================
// RECEIPTS
// ===================================

function printReceipt(id) {
  const p = payments.find(item => Number(item.id) === Number(id))

  if (!p) return

  const win = window.open('', '_blank')

  if (!win) {
    alert('Please allow pop-ups to print receipts.')
    return
  }

  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>Gold Fitness Receipt</title>
        <style>
          body {
            font-family: Arial;
            padding: 30px;
            color: #102653;
          }
          h1 { color: #0755d9; }
        </style>
      </head>

      <body>
        <h1>GOLD FITNESS</h1>
        <h2>Payment Receipt</h2>
        <p>Member: ${escapeHTML(p.name)}</p>
        <p>Amount: ${money(p.amount)}</p>
        <p>Date: ${escapeHTML(p.date)}</p>
        <p>Note: ${escapeHTML(p.note || '-')}</p>
        <p>Thank you!</p>
      </body>
    </html>
  `)

  win.document.close()
  win.print()
}

// ===================================
// MAIN RENDER
// ===================================

function render() {
  if (!authChecked) {
    app.innerHTML = '<div class="loading-screen">Loading...</div>'
    return
  }

  // Logged-in admin dashboard
  if (currentUser) {
    if (!dataLoaded) {
      app.innerHTML = '<div class="loading-screen">Loading Gym Dashboard...</div>'
      return
    }

    if (page === 'Dashboard') dashboard()
    else if (page === 'Members') membersPage()
    else if (page === 'Payments') paymentsPage()
    else if (page === 'Pending Fees') pendingFeesPage()
    else if (page === 'Reports') reportsPage()
    else if (page === 'QR Registration') qrPage()
    else if (page === 'Settings') settingsPage()
    else dashboard()

    document.querySelectorAll('[data-receipt]').forEach(button => {
      button.onclick = () => printReceipt(button.dataset.receipt)
    })

    return
  }

  // Logged out: Admin Login or Public Website
  if (location.hash === "#register") {
  renderPublicRegistration(app);
} else if (location.hash === "#admin") {
  renderAuth(app);
} else {
  publicWebsite();
}
}

// ===================================
// AUTH LISTENER
// ===================================

authReady.then(() => {
  onAuthStateChanged(auth, async user => {
    currentUser = user
    authChecked = true
    dataLoaded = false

    if (user) {
      try {
        await loadData()

        page = 'Dashboard'
        render()

      } catch (error) {
        console.error('Firestore Load Error:', error)

        app.innerHTML = `
          <section class="panel">
            <h2>Database Connection Error</h2>
            <p>${escapeHTML(error.message)}</p>
            <button id="retryLoad" class="primary">Retry</button>
          </section>
        `

        document.querySelector('#retryLoad').onclick = async () => {
          try {
            await loadData()
            render()
          } catch (e) {
            alert(e.message)
          }
        }
      }

    } else {
      members = []
      payments = []
      dataLoaded = false
      render()
    }
  })

}).catch(error => {
  console.error(error)

  app.innerHTML = `
    <section class="panel">
      <h2>Firebase Connection Error</h2>
      <p>${escapeHTML(error.message)}</p>
    </section>
  `
})

// Switch between public website and admin login
window.addEventListener('hashchange', () => {
  if (!currentUser && authChecked) {
    render()
  }
})
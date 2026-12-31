const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const theme = $("#theme"),
  menu = $("#menu"),
  nav = $("nav");
function setTheme(dark) {
  root.classList.toggle("dark", dark);
  theme.setAttribute("aria-pressed", dark);
  $("button#theme svg").innerHTML = dark
    ? '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'
    : '<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>';
}
try {
  setTheme(localStorage.theme === "dark");
} catch {}
theme.onclick = () => {
  setTheme(!root.classList.contains("dark"));
  try {
    localStorage.theme = root.classList.contains("dark") ? "dark" : "light";
  } catch {}
};
$("#year").textContent = new Date().getFullYear();
const links = [...nav.querySelectorAll("a")],
  line = $("nav i"),
  timeline = $(".timeline");
function update() {
  let active =
    links
      .filter(
        (a) => $(a.hash).getBoundingClientRect().top <= innerHeight * 0.33,
      )
      .pop() || links[0];
  if (scrollY + innerHeight >= root.scrollHeight - 2) active = links.at(-1);
  links.forEach((a) =>
    a === active
      ? a.setAttribute("aria-current", "location")
      : a.removeAttribute("aria-current"),
  );
  line.style.width = active.offsetWidth + "px";
  line.style.transform = "translateX(" + active.offsetLeft + "px)";
  const rect = timeline.getBoundingClientRect();
  timeline.style.setProperty(
    "--progress",
    Math.max(0, Math.min(1, (innerHeight * 0.86 - rect.top) / rect.height)),
  );
}
function showMenu(open) {
  nav.classList.toggle("show", open);
  menu.setAttribute("aria-expanded", open);
  update();
}
menu.onclick = () => showMenu(!nav.classList.contains("show"));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("show")) {
    showMenu(false);
    menu.focus();
  }
});
addEventListener("scroll", update, { passive: true });
addEventListener("resize", update);
document.fonts.ready.then(update);
update();

const board = $("#board"),
  piece = $("#piece"),
  hint = $("#hint");
const skills = [...document.querySelectorAll(".skills div")].flatMap((el) =>
  el.lastChild.textContent.trim().split(", "),
);
let position = 10,
  moves = 0,
  moving = false;
const x = (n) => n % 4,
  y = (n) => Math.floor(n / 4);
const square = (n) => "abcd"[x(n)] + (4 - y(n));
const translate = (a, b) => "translate(" + a * 100 + "%," + b * 100 + "%)";
const cells = Array.from({ length: 16 }, (_, i) => {
  const cell = document.createElement("button");
  cell.classList.toggle("shade", (x(i) + y(i)) % 2 === 1);
  cell.style.setProperty("--delay", (x(i) + y(i)) * 35 + "ms");
  cell.onclick = () => move(i);
  board.append(cell);
  return cell;
});
for (let i = 0; i < 4; i++) {
  for (const side of ["rank", "file"]) {
    const mark = document.createElement("small"),
      center = (i + 0.5) * 25 + "%";
    mark.textContent = side === "file" ? "abcd"[i] : 4 - i;
    mark.setAttribute("aria-hidden", "true");
    mark.style.left = side === "file" ? center : "-19px";
    mark.style.top = side === "file" ? "calc(100% + 18px)" : center;
    board.append(mark);
  }
}
function draw() {
  piece.style.transform = translate(x(position), y(position));
  cells.forEach((cell, i) => {
    cell.disabled = Math.abs((x(i) - x(position)) * (y(i) - y(position))) !== 2;
    cell.setAttribute(
      "aria-label",
      i === position
        ? "Knight on " + square(i)
        : cell.disabled
          ? square(i)
          : "Move knight to " + square(i),
    );
  });
}
async function move(i) {
  if (moving || cells[i].disabled) return;
  moving = true;
  $("#path")?.remove();
  const a = x(position),
    b = y(position),
    c = x(i),
    d = y(i);
  const corner = Math.abs(a - c) === 2 ? translate(c, b) : translate(a, d);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    await piece.animate(
      [
        { transform: translate(a, b) },
        { transform: corner + " translateY(-10%) scale(1.16)", offset: 0.62 },
        { transform: translate(c, d) },
      ],
      { duration: 450, easing: "ease-in-out" },
    ).finished;
  }
  const focused = board.contains(document.activeElement);
  position = i;
  draw();
  hint.textContent = skills[moves++ % skills.length];
  if (focused) cells.find((c) => !c.disabled).focus({ preventScroll: true });
  moving = false;
}
draw();

document.querySelectorAll(".project").forEach((row) => {
  const button = row.querySelector("button"),
    panel = row.querySelector(".panel");
  function expand(open) {
    row.classList.toggle("open", open);
    button.setAttribute("aria-expanded", open);
    panel.inert = !open;
  }
  row.onpointerenter = (e) => {
    if (e.pointerType === "mouse") expand(true);
  };
  row.onpointerleave = (e) => {
    if (e.pointerType === "mouse" && !row.matches(":focus-within"))
      expand(false);
  };
  row.onfocusin = (e) => {
    if (e.target.matches(":focus-visible")) expand(true);
  };
  row.onfocusout = (e) => {
    if (!row.contains(e.relatedTarget)) expand(false);
  };
  button.onclick = (e) => expand(e.pointerType === "mouse" || panel.inert);
  row.onkeydown = (e) => {
    if (e.key === "Escape") {
      button.focus();
      expand(false);
    }
  };
});

const form = $("form"),
  submit = $("form button"),
  result = $("#result");
submit.disabled = false;
form.onsubmit = async (event) => {
  event.preventDefault();
  const { name, email, message } = Object.fromEntries(new FormData(form));
  if (!name.trim() || !message.trim()) {
    result.textContent = "Please enter your name and a message.";
    return;
  }
  submit.disabled = true;
  result.textContent = "Sending…";
  const subject = "Portfolio enquiry from " + name,
    recipient = $("#email").href.slice(7);
  try {
    const response = await fetch(
      "https://api.emailjs.com/api/v1.0/email/send",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          service_id: "service_ubx0kkc",
          template_id: "template_hnt5kvf",
          user_id: "N7R4JFZIsormvuZdg",
          template_params: {
            name,
            email,
            subject,
            message,
            Name: name,
            Email: email,
            Subject: subject,
            Message: message,
            "Email Address": email,
            "Message Content": message,
            to_email: recipient,
            recipient_email: recipient,
            recipient,
            to_name: "Avdhesh Kumar",
            reply_to: email,
            from_name: name,
            from_email: email,
            user_name: name,
            user_email: email,
            date: new Date().toLocaleString("en-US"),
          },
        }),
      },
    );
    if (!response.ok) throw Error();
    result.textContent = "Message sent. Thanks for getting in touch!";
    form.reset();
  } catch {
    result.textContent =
      "Sending couldn’t be confirmed. Please try again or email me directly.";
  } finally {
    submit.disabled = false;
  }
};

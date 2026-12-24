const timeElement = document.getElementById("time");
const secondsElement = document.getElementById("seconds");
const dateElement = document.getElementById("date");

function formatNumber(number) {
    return String(number).padStart(2, "0");
}

function updateClock() {

    const now = new Date();

    const hours = formatNumber(now.getHours());
    const minutes = formatNumber(now.getMinutes());
    const seconds = formatNumber(now.getSeconds());

    timeElement.textContent = `${hours}:${minutes}`;
    secondsElement.textContent = seconds;

    dateElement.textContent = now.toLocaleDateString("ru-RU", {
        weekday: "long",
        day: "numeric",
        month: "long"
    });

}

updateClock();

setInterval(updateClock, 1000);

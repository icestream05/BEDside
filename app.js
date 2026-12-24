"use strict";

(function () {

  var LATITUDE = 56.0153;
  var LONGITUDE = 92.8932;

  var timeEl = document.getElementById("time");
  var dateEl = document.getElementById("date");
  var greetingEl = document.getElementById("greeting");

  var overlay = document.getElementById("settingsOverlay");
  var currentTheme = "obsidian";

  var weatherCodes = {
    0: ["Ясно", "☀️"],
    1: ["Преимущественно ясно", "🌤"],
    2: ["Переменная облачность", "⛅"],
    3: ["Пасмурно", "☁️"],
    45: ["Туман", "🌫"],
    48: ["Изморозь", "🌫"],
    51: ["Лёгкая морось", "🌦"],
    53: ["Морось", "🌦"],
    55: ["Сильная морось", "🌧"],
    61: ["Небольшой дождь", "🌧"],
    63: ["Дождь", "🌧"],
    65: ["Сильный дождь", "🌧"],
    71: ["Небольшой снег", "🌨"],
    73: ["Снег", "❄️"],
    75: ["Сильный снег", "❄️"],
    80: ["Ливень", "🌧"],
    81: ["Сильный ливень", "🌧"],
    82: ["Очень сильный ливень", "⛈"],
    95: ["Гроза", "⛈"],
    96: ["Гроза с градом", "⛈"],
    99: ["Сильная гроза", "⛈"]
  };

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  // Часы и дата

  function updateClock() {
    var now = new Date();
    var hour = now.getHours();

    timeEl.textContent =
      pad(hour) + ":" + pad(now.getMinutes());

    dateEl.textContent = now.toLocaleDateString("ru-RU", {
      weekday: "long",
      day: "numeric",
      month: "long"
    });

    if (hour < 5) {
      greetingEl.textContent = "ПОЗДНЯЯ НОЧЬ";
    } else if (hour < 12) {
      greetingEl.textContent = "ДОБРОЕ УТРО";
    } else if (hour < 18) {
      greetingEl.textContent = "ХОРОШЕГО ДНЯ";
    } else {
      greetingEl.textContent = "ДОБРЫЙ ВЕЧЕР";
    }

    applyNightMode();
  }

  // Ночной режим

  function applyNightMode() {
    var enabled = document.getElementById("nightMode").checked;
    var hour = new Date().getHours();

    var night = enabled && (hour >= 22 || hour < 7);

    document.body.classList.toggle("night-dim", night);
  }

  // Темы оформления

  function setTheme(theme) {
    currentTheme = theme;

    document.body.classList.remove(
      "theme-obsidian",
      "theme-sand",
      "theme-mint"
    );

    document.body.classList.add("theme-" + theme);

    var buttons = document.querySelectorAll(".theme-choice");

    buttons.forEach(function(button) {
      button.classList.toggle(
        "active",
        button.getAttribute("data-theme") === theme
      );
    });
  }

  // Открытие настроек

  function showSettings(show) {
    overlay.classList.toggle("hidden", !show);
  }

  document.getElementById("settingsButton")
    .addEventListener("click", function() {
      showSettings(true);
    });

  document.getElementById("closeSettings")
    .addEventListener("click", function() {
      showSettings(false);
    });

  overlay.addEventListener("click", function(event) {
    if (event.target === overlay) {
      showSettings(false);
    }
  });

  // Переключение тем

  document.getElementById("themeButton")
    .addEventListener("click", function() {
      var themes = ["obsidian", "sand", "mint"];

      var next = (themes.indexOf(currentTheme) + 1) % themes.length;

      setTheme(themes[next]);
    });

  document.querySelectorAll(".theme-choice")
    .forEach(function(button) {
      button.addEventListener("click", function() {
        setTheme(button.getAttribute("data-theme"));
      });
    });

  document.getElementById("nightMode")
    .addEventListener("change", applyNightMode);

  // Погода

  function loadWeather() {

    var url =
      "https://api.open-meteo.com/v1/forecast" +
      "?latitude=" + LATITUDE +
      "&longitude=" + LONGITUDE +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
      "&daily=temperature_2m_max,temperature_2m_min" +
      "&timezone=Asia%2FKrasnoyarsk";

    fetch(url)
      .then(function(response) {
        if (!response.ok) {
          throw new Error("Weather unavailable");
        }

        return response.json();
      })
      .then(function(data) {

        var current = data.current;
        var daily = data.daily;

        var weather = weatherCodes[current.weather_code];

        if (!weather) {
          weather = ["Погодные условия", "☁️"];
        }

        document.getElementById("temperature").textContent =
          Math.round(current.temperature_2m) + "°";

        document.getElementById("weatherIcon").textContent =
          weather[1];

        document.getElementById("weatherDescription").textContent =
          weather[0];

        document.getElementById("feelsLike").textContent =
          Math.round(current.apparent_temperature) + "°";

        document.getElementById("humidity").textContent =
          Math.round(current.relative_humidity_2m) + "%";

        document.getElementById("wind").textContent =
          Math.round(current.wind_speed_10m / 3.6) + " м/с";

        document.getElementById("highTemp").textContent =
          "↑ " + Math.round(daily.temperature_2m_max[0]) + "°";

        document.getElementById("lowTemp").textContent =
          "↓ " + Math.round(daily.temperature_2m_min[0]) + "°";

        document.getElementById("weatherUpdated").textContent =
          "ОБНОВЛЕНО · " +
          new Date().toLocaleTimeString("ru-RU", {
            hour: "2-digit",
            minute: "2-digit"
          });

        document.getElementById("statusText").textContent =
          "SYSTEM ONLINE";
      })
      .catch(function() {

        document.getElementById("weatherDescription").textContent =
          "Погода временно недоступна";

        document.getElementById("weatherUpdated").textContent =
          "ПРОВЕРЬТЕ ПОДКЛЮЧЕНИЕ К ИНТЕРНЕТУ";

        document.getElementById("statusText").textContent =
          "WEATHER OFFLINE";
      });
  }

  // Запуск

  updateClock();

  window.setInterval(updateClock, 15000);

  loadWeather();

  window.setInterval(loadWeather, 30 * 60 * 1000);

}());

"use strict";

(function () {

  var LATITUDE = 56.0153;
  var LONGITUDE = 92.8932;

  var $ = function (id) {
    return document.getElementById(id);
  };

  var defaults = {
    theme: "obsidian",
    format24: true,
    showDate: true,
    showGreeting: true,
    nightMode: true,
    nightStart: "22:00",
    nightEnd: "07:00",
    dimIntensity: 38,
    nightstandSchedule: false,
    standStart: "23:00",
    standEnd: "07:00",
    standManual: true,
    showWeather: true
  };

  var settings = {};
  var manualNightstand = false;
  var scheduledDismissed = false;
  var currentTheme = "obsidian";

  var overlay = $("settingsOverlay");

  /* =================================
     STORAGE
  ================================= */

  function loadSettings() {
    try {
      var saved = localStorage.getItem("bedside_settings");

      if (saved) {
        var parsed = JSON.parse(saved);

        for (var key in defaults) {
          if (defaults.hasOwnProperty(key)) {
            settings[key] =
              parsed.hasOwnProperty(key) ?
              parsed[key] : defaults[key];
          }
        }
      } else {
        settings = JSON.parse(JSON.stringify(defaults));
      }
    } catch (e) {
      settings = JSON.parse(JSON.stringify(defaults));
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(
        "bedside_settings",
        JSON.stringify(settings)
      );
    } catch (e) {
      console.log("BEDside: storage unavailable");
    }
  }

  /* =================================
     SETTINGS CONTROLS
  ================================= */

  function syncControls() {
    $("format24").checked = settings.format24;
    $("showDate").checked = settings.showDate;
    $("showGreeting").checked = settings.showGreeting;

    $("nightMode").checked = settings.nightMode;
    $("nightStart").value = settings.nightStart;
    $("nightEnd").value = settings.nightEnd;

    $("dimIntensity").value = settings.dimIntensity;
    $("dimValue").textContent = settings.dimIntensity + "%";

    $("nightstandSchedule").checked =
      settings.nightstandSchedule;

    $("standStart").value = settings.standStart;
    $("standEnd").value = settings.standEnd;

    $("standManual").checked = settings.standManual;
    $("showWeather").checked = settings.showWeather;

    setTheme(settings.theme);
    applyDisplaySettings();
  }

  function bindCheckbox(id, key, callback) {
    $(id).addEventListener("change", function () {
      settings[key] = this.checked;
      saveSettings();

      if (callback) {
        callback();
      }
    });
  }

  function bindTime(id, key, callback) {
    $(id).addEventListener("change", function () {
      if (!this.value) return;

      settings[key] = this.value;
      saveSettings();

      if (callback) {
        callback();
      }
    });
  }

  function bindSettings() {

    bindCheckbox("format24", "format24", updateClock);
    bindCheckbox("showDate", "showDate", applyDisplaySettings);
    bindCheckbox("showGreeting", "showGreeting", applyDisplaySettings);

    bindCheckbox("nightMode", "nightMode", applyNightMode);

    bindTime("nightStart", "nightStart", applyNightMode);
    bindTime("nightEnd", "nightEnd", applyNightMode);

    bindCheckbox(
      "nightstandSchedule",
      "nightstandSchedule",
      updateNightstand
    );

    bindTime("standStart", "standStart", updateNightstand);
    bindTime("standEnd", "standEnd", updateNightstand);

    bindCheckbox(
      "standManual",
      "standManual",
      function () {
        if (!settings.standManual) {
          manualNightstand = false;
        }
        updateNightstand();
      }
    );

    bindCheckbox("showWeather", "showWeather", applyDisplaySettings);

    $("dimIntensity").addEventListener("input", function () {
      settings.dimIntensity = Number(this.value);

      $("dimValue").textContent =
        settings.dimIntensity + "%";

      applyNightMode();
    });

    $("dimIntensity").addEventListener("change", saveSettings);

  }

  /* =================================
     CLOCK
  ================================= */

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function updateClock() {

    var now = new Date();

    var hour = now.getHours();
    var displayHour = hour;

    if (!settings.format24) {
      displayHour = hour % 12 || 12;
    }

    $("time").textContent =
      pad(displayHour) + ":" + pad(now.getMinutes());

    $("date").textContent =
      now.toLocaleDateString("ru-RU", {
        weekday: "long",
        day: "numeric",
        month: "long"
      });

    if (hour < 5) {
      $("greeting").textContent = "ПОЗДНЯЯ НОЧЬ";
    } else if (hour < 12) {
      $("greeting").textContent = "ДОБРОЕ УТРО";
    } else if (hour < 18) {
      $("greeting").textContent = "ХОРОШЕГО ДНЯ";
    } else {
      $("greeting").textContent = "ДОБРЫЙ ВЕЧЕР";
    }

    applyDisplaySettings();
    applyNightMode();
    updateNightstand();
  }

  function applyDisplaySettings() {
    $("dateLine").style.display =
      settings.showDate ? "flex" : "none";

    $("greeting").style.display =
      settings.showGreeting ? "block" : "none";

    $("weatherCard").style.display =
      settings.showWeather ? "" : "none";
  }

  /* =================================
     TIME SCHEDULE
  ================================= */

  function isWithinSchedule(start, end) {

    var now = new Date();
    var current = now.getHours() * 60 + now.getMinutes();

    var startParts = start.split(":");
    var endParts = end.split(":");

    var from =
      Number(startParts[0]) * 60 +
      Number(startParts[1]);

    var to =
      Number(endParts[0]) * 60 +
      Number(endParts[1]);

    if (from === to) {
      return true;
    }

    if (from < to) {
      return current >= from && current < to;
    }

    return current >= from || current < to;
  }

  /* =================================
     NIGHT MODE
  ================================= */

  function applyNightMode() {

    var active =
      settings.nightMode &&
      isWithinSchedule(
        settings.nightStart,
        settings.nightEnd
      );

    document.documentElement.style.setProperty(
      "--dim-level",
      settings.dimIntensity / 100
    );

    document.body.classList.toggle(
      "night-dim",
      active
    );

    updateThemeColor();
  }

  /* =================================
     NIGHTSTAND MODE
  ================================= */

  function updateNightstand() {

    var scheduled =
      settings.nightstandSchedule &&
      isWithinSchedule(
        settings.standStart,
        settings.standEnd
      );

    if (!scheduled) {
      scheduledDismissed = false;
    }

    var shouldActivate =
      (scheduled && !scheduledDismissed) ||
      (manualNightstand && settings.standManual);

    document.body.classList.toggle(
      "nightstand",
      shouldActivate
    );

    updateThemeColor();
  }

  function toggleNightstand() {

    if (!settings.standManual) {
      return;
    }

    if (document.body.classList.contains("nightstand")) {

      manualNightstand = false;

      if (
        settings.nightstandSchedule &&
        isWithinSchedule(settings.standStart, settings.standEnd)
      ) {
        scheduledDismissed = true;
      }

    } else {

      manualNightstand = true;
    }

    updateNightstand();
  }

  $("nightstandButton").addEventListener(
    "click",
    toggleNightstand
  );

  $("appShell").addEventListener("click", function (event) {

    if (!document.body.classList.contains("nightstand")) {
      return;
    }

    if (event.target.id === "nightstandButton") {
      return;
    }

    manualNightstand = false;
    scheduledDismissed = true;

    updateNightstand();
  });

  /* =================================
     THEMES
  ================================= */

  function setTheme(theme) {

    if (
      theme !== "obsidian" &&
      theme !== "sand" &&
      theme !== "mint"
    ) {
      theme = "obsidian";
    }

    currentTheme = theme;
    settings.theme = theme;

    document.body.classList.remove(
      "theme-obsidian",
      "theme-sand",
      "theme-mint"
    );

    document.body.classList.add("theme-" + theme);

    var buttons = document.querySelectorAll(".theme-choice");

    for (var i = 0; i < buttons.length; i++) {

      buttons[i].classList.toggle(
        "active",
        buttons[i].getAttribute("data-theme") === theme
      );
    }

    updateThemeColor();
  }

  function updateThemeColor() {

    var color = "#090b10";

    if (document.body.classList.contains("theme-sand")) {
      color = "#e9e2d5";
    }

    if (document.body.classList.contains("theme-mint")) {
      color = "#071411";
    }

    if (document.body.classList.contains("nightstand")) {
      color = "#000000";
    }

    var meta = document.querySelector('meta[name="theme-color"]');

    if (meta) {
      meta.setAttribute("content", color);
    }
  }

  document.querySelectorAll(".theme-choice")
    .forEach(function (button) {

      button.addEventListener("click", function () {

        setTheme(this.getAttribute("data-theme"));
        saveSettings();

      });

    });

  $("themeButton").addEventListener("click", function () {

    var themes = ["obsidian", "sand", "mint"];

    var next =
      (themes.indexOf(currentTheme) + 1) % themes.length;

    setTheme(themes[next]);
    saveSettings();

  });

  /* =================================
     SETTINGS PANEL
  ================================= */

  function showSettings(show) {
  alert("SHOW SETTINGS: " + show);
  overlay.classList.remove("hidden");
  overlay.style.display = "flex";
  overlay.style.zIndex = "99999";
}

  $("settingsButton").addEventListener("click", function () {
    alert("SETTINGS BUTTON WORKS");
    showSettings(true);
});

  $("closeSettings").addEventListener("click", function () {
    showSettings(false);
  });

  overlay.addEventListener("click", function (event) {

    if (event.target === overlay) {
      showSettings(false);
    }

  });

  /* =================================
     RESET
  ================================= */

  $("resetSettings").addEventListener("click", function () {

    if (!confirm("Сбросить все настройки BEDside?")) {
      return;
    }

    settings = JSON.parse(JSON.stringify(defaults));

    manualNightstand = false;
    scheduledDismissed = false;

    saveSettings();
    syncControls();

    applyNightMode();
    updateNightstand();
    updateClock();

  });

  /* =================================
     WEATHER
  ================================= */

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

  function loadWeather() {

    if (!settings.showWeather) {
      return;
    }

    var url =
      "https://api.open-meteo.com/v1/forecast" +
      "?latitude=" + LATITUDE +
      "&longitude=" + LONGITUDE +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
      "&daily=temperature_2m_max,temperature_2m_min" +
      "&timezone=Asia%2FKrasnoyarsk";

    fetch(url)

      .then(function (response) {

        if (!response.ok) {
          throw new Error("Weather unavailable");
        }

        return response.json();

      })

      .then(function (data) {

        var current = data.current;
        var daily = data.daily;

        var weather =
          weatherCodes[current.weather_code] ||
          ["Погодные условия", "☁️"];

        $("temperature").textContent =
          Math.round(current.temperature_2m) + "°";

        $("weatherIcon").textContent = weather[1];

        $("weatherDescription").textContent = weather[0];

        $("feelsLike").textContent =
          Math.round(current.apparent_temperature) + "°";

        $("humidity").textContent =
          Math.round(current.relative_humidity_2m) + "%";

        $("wind").textContent =
          Math.round(current.wind_speed_10m / 3.6) + " м/с";

        $("highTemp").textContent =
          "↑ " + Math.round(daily.temperature_2m_max[0]) + "°";

        $("lowTemp").textContent =
          "↓ " + Math.round(daily.temperature_2m_min[0]) + "°";

        $("weatherUpdated").textContent =
          "ОБНОВЛЕНО · " +
          new Date().toLocaleTimeString("ru-RU", {
            hour: "2-digit",
            minute: "2-digit"
          });

        $("statusText").textContent = "SYSTEM ONLINE";

      })

      .catch(function () {

        $("weatherDescription").textContent =
          "Погода временно недоступна";

        $("weatherUpdated").textContent =
          "ПРОВЕРЬТЕ ПОДКЛЮЧЕНИЕ К ИНТЕРНЕТУ";

        $("statusText").textContent = "WEATHER OFFLINE";

      });

  }

  /* =================================
     START
  ================================= */

  loadSettings();

  syncControls();

  bindSettings();

  updateClock();

  loadWeather();

  window.setInterval(updateClock, 15000);

  window.setInterval(loadWeather, 30 * 60 * 1000);

}());

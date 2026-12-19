// ===================================================
// ملف script.js
// منطق نظام حجز مواعيد مناقشة المشاريع النهائية
// بيعتمد على المتغيرات الموجودة في ملف data.js
// (لازم ملف data.js يتحمل قبل هاد الملف في صفحة index.html)
// ===================================================


// ---------------------------------------------------
// 1) المتغيرات العامة: بنخزن فيها اختيارات الطالب
// ---------------------------------------------------
var currentStep = 1;          // رقم المرحلة الحالية
var selectedCourse = null;    // المساق المختار
var selectedLecturer = null;  // المحاضر المختار
var selectedDay = null;       // اليوم المختار
var selectedSlot = null;      // الفترة المختارة

// بجيب عناصر الصفحة مرة وحدة وبخزنها في متغيرات (document.getElementById)
var coursesList = document.getElementById("coursesList");
var lecturersList = document.getElementById("lecturersList");
var daysList = document.getElementById("daysList");
var slotsGrid = document.getElementById("slotsGrid");
var bookingForm = document.getElementById("bookingForm");
var formPlaceholder = document.getElementById("formPlaceholder");
var selectedSlotText = document.getElementById("selectedSlotText");
var globalMessage = document.getElementById("globalMessage");


// ---------------------------------------------------
// 2) دوال مساعدة للوقت
// ---------------------------------------------------

// بتحول وقت مكتوب مثل "08:20" لعدد دقائق (500) عشان أقدر أحسب عليه
function timeToMinutes(timeText) {
  var parts = timeText.split(":");              // "08:20" تصير ["08", "20"]
  var hours = parseInt(parts[0], 10);           // parseInt بتحول النص لرقم
  var minutes = parseInt(parts[1], 10);
  return hours * 60 + minutes;
}

// بتعمل العكس: بتحول عدد الدقائق لنص مثل "08:20"
function minutesToTime(totalMinutes) {
  var hours = Math.floor(totalMinutes / 60);    // الساعات
  var minutes = totalMinutes % 60;              // الدقائق المتبقية
  // لو الرقم أقل من 10 بنحط صفر قبله عشان يصير 08 مش 8
  if (hours < 10) {
    hours = "0" + hours;
  }
  if (minutes < 10) {
    minutes = "0" + minutes;
  }
  return hours + ":" + minutes;
}


// ---------------------------------------------------
// 3) توليد الفترات الزمنية تلقائياً
// ---------------------------------------------------

// بترجع مصفوفة فيها كل الفترات من بداية الدوام لنهايته
// كل فترة عبارة عن كائن: { start, end, isBreak }
function generateSlots() {
  var slots = [];
  var workStart = timeToMinutes(SETTINGS.workStart);
  var workEnd = timeToMinutes(SETTINGS.workEnd);
  var breakStart = timeToMinutes(SETTINGS.breakStart);
  var breakEnd = timeToMinutes(SETTINGS.breakEnd);
  var step = SETTINGS.slotMinutes;

  // حلقة for: بنبدأ من بداية الدوام وكل مرة بنزيد 20 دقيقة
  for (var t = workStart; t + step <= workEnd; t = t + step) {
    var slotEnd = t + step;

    // الفترة بتكون داخل الاستراحة إذا بدايتها قبل نهاية الاستراحة
    // ونهايتها بعد بداية الاستراحة
    var inBreak = false;
    if (t < breakEnd && slotEnd > breakStart) {
      inBreak = true;
    }

    slots.push({
      start: minutesToTime(t),
      end: minutesToTime(slotEnd),
      isBreak: inBreak
    });
  }
  return slots;
}

// بتحسب كم فترة بتنحجز فعلاً (بدون فترات الاستراحة)
function countBookableSlots() {
  var slots = generateSlots();
  var count = 0;
  for (var i = 0; i < slots.length; i++) {
    if (slots[i].isBreak === false) {
      count++;
    }
  }
  return count;
}


// ---------------------------------------------------
// 4) التخزين المحلي localStorage و JSON
// (هاد الجزء تعلمته من مصادر خارج الكتاب - موضح في مستند التوثيق)
// ---------------------------------------------------

// بتقرأ كل الحجوزات المحفوظة وبترجعها كمصفوفة
function loadBookings() {
  var saved = localStorage.getItem(SETTINGS.storageKey);
  if (saved === null) {
    return [];                       // لسا ما في حجوزات
  }
  return JSON.parse(saved);          // بتحول النص المخزن لمصفوفة
}

// بتحفظ مصفوفة الحجوزات كنص JSON
function saveBookings(bookingsList) {
  localStorage.setItem(SETTINGS.storageKey, JSON.stringify(bookingsList));
}

// بتفحص هل الفترة محجوزة لنفس المحاضر ونفس اليوم
function isSlotBooked(lecturerId, date, start) {
  var bookings = loadBookings();
  for (var i = 0; i < bookings.length; i++) {
    if (bookings[i].lecturerId === lecturerId &&
        bookings[i].date === date &&
        bookings[i].slotStart === start) {
      return true;
    }
  }
  return false;
}

// بتحسب عدد الحجوزات لمحاضر في يوم معين
function countBooked(lecturerId, date) {
  var bookings = loadBookings();
  var count = 0;
  for (var i = 0; i < bookings.length; i++) {
    if (bookings[i].lecturerId === lecturerId && bookings[i].date === date) {
      count++;
    }
  }
  return count;
}

// بتدور على المحاضر من رقمه
function findLecturer(lecturerId) {
  for (var i = 0; i < LECTURERS.length; i++) {
    if (LECTURERS[i].id === lecturerId) {
      return LECTURERS[i];
    }
  }
  return null;
}


// ---------------------------------------------------
// 5) الرسائل والتنقل بين المراحل
// ---------------------------------------------------

// بتعرض رسالة للطالب، النوع إما "success" أو "error"
function showMessage(text, type) {
  globalMessage.textContent = text;
  globalMessage.className = "message " + type;
  globalMessage.hidden = false;
}

function hideMessage() {
  globalMessage.textContent = "";
  globalMessage.hidden = true;
}

// بتعرض المرحلة المطلوبة وبتخفي باقي المراحل
function showStep(stepNumber) {
  currentStep = stepNumber;

  for (var i = 1; i <= 4; i++) {
    var section = document.getElementById("step" + i);
    var button = document.getElementById("stepBtn" + i);

    // نعرض المرحلة الحالية بس ونخفي الباقي
    section.hidden = (i !== stepNumber);

    // تلوين زر المرحلة في الشريط الي فوق
    if (i === stepNumber) {
      button.className = "step active";
    } else if (i < stepNumber) {
      button.className = "step done";
    } else {
      button.className = "step";
    }

    // ما بسمح للطالب يقفز لمرحلة قدام، بس يرجع لورا
    button.disabled = (i > stepNumber);
  }

  hideMessage();
}


// ---------------------------------------------------
// 6) بناء الصفحات (المراحل) بالـ DOM
// ---------------------------------------------------

// دالة بتبني بطاقة (card) جاهزة وبترجعها
// onClickFunction هي الدالة الي بتشتغل لما الطالب يضغط على الزر
function createCard(badgeText, titleText, noteText, buttonText, onClickFunction) {
  var card = document.createElement("article");
  card.className = "card";

  if (badgeText !== "") {
    var badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = badgeText;
    card.appendChild(badge);
  }

  var title = document.createElement("h3");
  title.textContent = titleText;
  card.appendChild(title);

  if (noteText !== "") {
    var note = document.createElement("p");
    note.className = "note";
    note.textContent = noteText;
    card.appendChild(note);
  }

  var button = document.createElement("button");
  button.type = "button";
  button.className = "btn-primary";
  button.textContent = buttonText;
  button.addEventListener("click", onClickFunction);
  card.appendChild(button);

  return card;
}

// ----- المرحلة 1: المساقات -----

// بعمل دالة منفصلة لكل مساق عشان كل زر يحفظ المساق الخاص فيه
// (لو كتبت الكود جوا حلقة for مباشرة بتصير كل الأزرار تاخد آخر مساق)
function addCourseCard(course) {
  var names = "";
  for (var i = 0; i < course.lecturerIds.length; i++) {
    var lecturer = findLecturer(course.lecturerIds[i]);
    if (i > 0) {
      names = names + "، ";
    }
    names = names + lecturer.name;
  }

  var card = createCard(course.code, course.name, names, "اختيار المساق", function () {
    chooseCourse(course);
  });
  coursesList.appendChild(card);
}

function showCourses() {
  coursesList.innerHTML = "";         // بفضي القائمة أول
  for (var i = 0; i < COURSES.length; i++) {
    addCourseCard(COURSES[i]);
  }
}

function chooseCourse(course) {
  selectedCourse = course;
  selectedLecturer = null;
  selectedDay = null;
  selectedSlot = null;
  showLecturers();
  showStep(2);
}

// ----- المرحلة 2: المحاضرين (بس محاضري المساق المختار) -----

function addLecturerCard(lecturer) {
  var daysCount = LECTURER_DAYS[lecturer.id].length;
  var card = createCard("محاضر", lecturer.name, "عدد أيام المناقشة: " + daysCount,
    "اختيار المحاضر", function () {
      chooseLecturer(lecturer);
    });
  lecturersList.appendChild(card);
}

function showLecturers() {
  document.getElementById("step2Sub").textContent = "المساق: " + selectedCourse.name;
  lecturersList.innerHTML = "";

  // بمر على أرقام المحاضرين الخاصة بالمساق بس
  for (var i = 0; i < selectedCourse.lecturerIds.length; i++) {
    var lecturer = findLecturer(selectedCourse.lecturerIds[i]);
    addLecturerCard(lecturer);
  }
}

function chooseLecturer(lecturer) {
  selectedLecturer = lecturer;
  selectedDay = null;
  selectedSlot = null;
  showDays();
  showStep(3);
}

// ----- المرحلة 3: الأيام المتاحة للمحاضر -----

function addDayCard(day, freeCount) {
  var card = createCard(day.dayName, day.date, freeCount + " فترة متاحة", "اختيار اليوم", function () {
    chooseDay(day);
  });
  card.className = "card day-card";
  daysList.appendChild(card);
}

function showDays() {
  document.getElementById("step3Sub").textContent =
    selectedCourse.name + " - " + selectedLecturer.name;
  daysList.innerHTML = "";

  var days = LECTURER_DAYS[selectedLecturer.id];
  var total = countBookableSlots();

  for (var i = 0; i < days.length; i++) {
    // الفترات المتاحة = كل الفترات - المحجوزة
    var free = total - countBooked(selectedLecturer.id, days[i].date);
    addDayCard(days[i], free);
  }
}

function chooseDay(day) {
  selectedDay = day;
  selectedSlot = null;
  resetForm();
  showSlots();
  showStep(4);
}

// ----- المرحلة 4: الفترات الزمنية -----

function addSlotButton(slot) {
  var booked = isSlotBooked(selectedLecturer.id, selectedDay.date, slot.start);

  var button = document.createElement("button");
  button.type = "button";
  button.setAttribute("data-start", slot.start);

  var stateText = "متاح";
  if (booked) {
    button.className = "slot booked";
    button.disabled = true;           // الفترة المحجوزة ما بتنضغط
    stateText = "محجوز";
  } else {
    button.className = "slot available";
    button.addEventListener("click", function () {
      chooseSlot(slot);
    });
  }

  button.innerHTML = '<span class="slot-time" dir="ltr">' + slot.start + " - " + slot.end +
                     '</span><span class="slot-state">' + stateText + "</span>";
  slotsGrid.appendChild(button);
}

function showSlots() {
  document.getElementById("step4Sub").textContent =
    selectedCourse.name + " - " + selectedLecturer.name + "، " + selectedDay.label;
  slotsGrid.innerHTML = "";

  var slots = generateSlots();
  var breakShown = false;

  for (var i = 0; i < slots.length; i++) {
    if (slots[i].isBreak) {
      // فترات الاستراحة ما بنعرضها كأزرار، بنعرض شريط واحد بس
      if (breakShown === false) {
        var bar = document.createElement("div");
        bar.className = "break-bar";
        bar.textContent = "استراحة من " + SETTINGS.breakStart + " إلى " + SETTINGS.breakEnd;
        slotsGrid.appendChild(bar);
        breakShown = true;
      }
    } else {
      addSlotButton(slots[i]);
    }
  }
}

// لما الطالب يختار فترة متاحة
function chooseSlot(slot) {
  selectedSlot = slot;

  // بلون الفترة المختارة وبرجع الباقي لوضعه الطبيعي
  var buttons = document.getElementsByClassName("slot");
  for (var i = 0; i < buttons.length; i++) {
    if (buttons[i].disabled === false) {
      if (buttons[i].getAttribute("data-start") === slot.start) {
        buttons[i].className = "slot selected";
      } else {
        buttons[i].className = "slot available";
      }
    }
  }

  selectedSlotText.textContent = "من " + slot.start + " إلى " + slot.end;
  formPlaceholder.hidden = true;     // بخفي رسالة "اختر فترة"
  bookingForm.hidden = false;        // وبظهر النموذج
  clearAllErrors();
  hideMessage();
}

// بتفضي النموذج وبترجع تخفيه
function resetForm() {
  bookingForm.reset();
  bookingForm.hidden = true;
  formPlaceholder.hidden = false;
  clearAllErrors();
}


// ---------------------------------------------------
// 7) التحقق من المدخلات (Validation)
// كل دالة بترجع نص الخطأ، وإذا القيمة صحيحة بترجع "" (نص فاضي)
// ---------------------------------------------------

// بتفحص هل الحرف عربي أو إنجليزي
function isLetter(ch) {
  var arabic = (ch >= "\u0600" && ch <= "\u06FF");     // مدى الحروف العربية
  var english = (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z");
  return arabic || english;
}

// بتفحص هل الحرف رقم من 0 إلى 9
function isDigit(ch) {
  return ch >= "0" && ch <= "9";
}

function checkFullName(value) {
  var name = value.trim();                  // trim بتشيل المسافات من أول النص وآخره
  if (name === "") {
    return "الاسم الكامل مطلوب.";
  }
  if (name.length < 3 || name.length > 100) {
    return "الاسم لازم يكون من 3 إلى 100 حرف.";
  }
  // بفحص كل حرف: لازم يكون حرف أو مسافة (يعني بدون أرقام)
  for (var i = 0; i < name.length; i++) {
    var ch = name.charAt(i);
    if (ch !== " " && isLetter(ch) === false) {
      return "الاسم بقبل حروف عربية وإنجليزية ومسافات فقط، بدون أرقام.";
    }
  }
  return "";
}

function checkStudentId(value) {
  if (value === "") {
    return "الرقم الجامعي مطلوب.";
  }
  if (value.length !== SETTINGS.studentIdLength) {
    return "الرقم الجامعي لازم يكون " + SETTINGS.studentIdLength + " أرقام بالضبط.";
  }
  // كل حرف لازم يكون رقم (هيك بمنع الحروف والمسافات)
  for (var i = 0; i < value.length; i++) {
    if (isDigit(value.charAt(i)) === false) {
      return "الرقم الجامعي لازم يكون أرقام فقط، بدون حروف أو مسافات.";
    }
  }
  return "";
}

function checkEmail(value) {
  var email = value.trim();
  if (email === "") {
    return "البريد الإلكتروني مطلوب.";
  }
  if (email.length > 100) {
    return "البريد الإلكتروني لازم ما يزيد عن 100 حرف.";
  }
  if (email.indexOf(" ") !== -1) {
    return "البريد الإلكتروني ما بجوز يحتوي على مسافات.";
  }

  // لازم يكون فيه علامة @ وحدة بس، مش في أول النص
  var at = email.indexOf("@");
  if (at < 1 || at !== email.lastIndexOf("@")) {
    return "صيغة البريد الإلكتروني غير صحيحة.";
  }

  // لازم يكون فيه نقطة بعد @ (مثل example.com) وما تكون آخر حرف
  var dot = email.lastIndexOf(".");
  if (dot < at + 2 || dot === email.length - 1) {
    return "صيغة البريد الإلكتروني غير صحيحة.";
  }
  return "";
}

function checkProjectTitle(value) {
  var title = value.trim();
  if (title === "") {
    return "عنوان المشروع مطلوب.";
  }
  if (title.length < 5 || title.length > 100) {
    return "عنوان المشروع لازم يكون من 5 إلى 100 حرف.";
  }
  return "";
}

// بتعرض رسالة الخطأ تحت الحقل وبتلون الحقل بالأحمر
function showError(fieldId, message) {
  document.getElementById(fieldId + "Error").textContent = message;
  var input = document.getElementById(fieldId);
  if (message === "") {
    input.className = "";
  } else {
    input.className = "invalid";
  }
}

function clearAllErrors() {
  showError("fullName", "");
  showError("studentId", "");
  showError("email", "");
  showError("projectTitle", "");
}

// بتفحص كل الحقول مع بعض، وبترجع true إذا كلها صح
function validateForm() {
  var ok = true;

  var nameError = checkFullName(document.getElementById("fullName").value);
  showError("fullName", nameError);
  if (nameError !== "") { ok = false; }

  var idError = checkStudentId(document.getElementById("studentId").value);
  showError("studentId", idError);
  if (idError !== "") { ok = false; }

  var emailError = checkEmail(document.getElementById("email").value);
  showError("email", emailError);
  if (emailError !== "") { ok = false; }

  var titleError = checkProjectTitle(document.getElementById("projectTitle").value);
  showError("projectTitle", titleError);
  if (titleError !== "") { ok = false; }

  return ok;
}


// ---------------------------------------------------
// 8) تأكيد الحجز وحفظه
// ---------------------------------------------------

function confirmBooking(event) {
  event.preventDefault();      // بمنع الصفحة من إعادة التحميل عند الإرسال
  hideMessage();

  // لازم يكون الطالب اختار فترة
  if (selectedSlot === null) {
    showMessage("اختار فترة زمنية أول.", "error");
    return;
  }

  // 1) فحص البيانات، وإذا في خطأ ما بنحفظ شي
  if (validateForm() === false) {
    showMessage("صحح الأخطاء الظاهرة في النموذج.", "error");
    return;
  }

  // 2) منع الحجز المكرر (نفس المحاضر ونفس اليوم ونفس الفترة)
  if (isSlotBooked(selectedLecturer.id, selectedDay.date, selectedSlot.start)) {
    showMessage("هاي الفترة انحجزت، اختار فترة ثانية.", "error");
    selectedSlot = null;
    resetForm();
    showSlots();
    return;
  }

  // 3) بجهز كائن الحجز
  var booking = {
    courseId: selectedCourse.id,
    courseName: selectedCourse.name,
    lecturerId: selectedLecturer.id,
    lecturerName: selectedLecturer.name,
    date: selectedDay.date,
    slotStart: selectedSlot.start,
    slotEnd: selectedSlot.end,
    fullName: document.getElementById("fullName").value.trim(),
    studentId: document.getElementById("studentId").value,
    email: document.getElementById("email").value.trim(),
    projectTitle: document.getElementById("projectTitle").value.trim()
  };

  // 4) بضيفه للمصفوفة وبحفظها
  var bookings = loadBookings();
  bookings.push(booking);
  saveBookings(bookings);

  // 5) رسالة النجاح وتحديث الفترات (الفترة بتصير حمرا ومعطلة)
  var message = "تم تأكيد الحجز بنجاح. " + booking.fullName + "، موعدك مع " +
                booking.lecturerName + " يوم " + selectedDay.label +
                " من " + booking.slotStart + " إلى " + booking.slotEnd + ".";
  selectedSlot = null;
  resetForm();
  showSlots();
  showMessage(message, "success");
}


// ---------------------------------------------------
// 9) ربط الأحداث (Events) وتشغيل الصفحة
// ---------------------------------------------------

// أزرار "العودة": كل زر عليه data-back فيه رقم المرحلة الي بيرجع لها
function addBackButton(button) {
  button.addEventListener("click", function () {
    var target = parseInt(button.getAttribute("data-back"), 10);
    if (target === 3) {
      showDays();          // بحدث عدد الفترات المتاحة قبل ما أرجع
    }
    showStep(target);
  });
}

// أزرار المراحل في الشريط العلوي (بسمح بس بالرجوع لمرحلة سابقة)
function addStepButton(button) {
  button.addEventListener("click", function () {
    var target = parseInt(button.getAttribute("data-step"), 10);
    if (target < currentStep) {
      if (target === 3) {
        showDays();
      }
      showStep(target);
    }
  });
}

// بفحص الحقل أول ما الطالب يطلع منه (حدث blur)
function addBlurCheck(fieldId, checkFunction) {
  document.getElementById(fieldId).addEventListener("blur", function () {
    showError(fieldId, checkFunction(document.getElementById(fieldId).value));
  });
}

function startApp() {
  var backButtons = document.querySelectorAll("[data-back]");
  for (var i = 0; i < backButtons.length; i++) {
    addBackButton(backButtons[i]);
  }

  var stepButtons = document.getElementsByClassName("step");
  for (var j = 0; j < stepButtons.length; j++) {
    addStepButton(stepButtons[j]);
  }

  addBlurCheck("fullName", checkFullName);
  addBlurCheck("studentId", checkStudentId);
  addBlurCheck("email", checkEmail);
  addBlurCheck("projectTitle", checkProjectTitle);

  // حدث إرسال النموذج
  bookingForm.addEventListener("submit", confirmBooking);

  showCourses();
  showStep(1);
}

startApp();

// 课程列表，运行时保存在内存中，同时持久化到 localStorage
var courses = [];
var selectedYear = '';

var STORAGE_KEY = 'grade_calculator_courses';

// 将课程列表写入 localStorage
function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
}

// 从 localStorage 读取课程列表；读取失败时保持空数组
function loadFromStorage() {
  try {
    var data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      courses = JSON.parse(data);
    }
  } catch (e) {
    courses = [];
  }
}

// 获取页面上需要操作的元素
var inputName      = document.getElementById('input-name');
var inputCredit    = document.getElementById('input-credit');
var inputScore     = document.getElementById('input-score');
var btnAdd         = document.getElementById('btn-add');
var btnCancel      = document.getElementById('btn-cancel');
var selectModule   = document.getElementById('select-module');
var labelModule    = document.getElementById('label-module');
var moduleSemester = document.getElementById('module-semester');
var targetNoYear          = document.getElementById('target-no-year');
var targetContent         = document.getElementById('target-content');
var targetTotalCredits    = document.getElementById('target-total-credits');
var targetDoneCredits     = document.getElementById('target-done-credits');
var targetRemainingCredits = document.getElementById('target-remaining-credits');
var inputTarget           = document.getElementById('input-target');
var targetResult          = document.getElementById('target-result');
var btnExport             = document.getElementById('btn-export');
var btnImportTrigger = document.getElementById('btn-import-trigger');
var inputImport    = document.getElementById('input-import');
var importMessage  = document.getElementById('import-message');
var courseList     = document.getElementById('course-list');
var emptyTip       = document.getElementById('empty-tip');
var resultCount    = document.getElementById('result-count');
var resultCredits  = document.getElementById('result-credits');
var resultAverage  = document.getElementById('result-average');
var errorMessage   = document.getElementById('error-message');

// 当前正在编辑的课程 id；null 表示处于添加模式
var editingId = null;

// 返回已添加课程中所有模板课程代码的集合
function getUsedTemplateCodes() {
  var used = {};
  for (var i = 0; i < courses.length; i++) {
    if (courses[i].templateCode) {
      used[courses[i].templateCode] = true;
    }
  }
  return used;
}

// 根据当前年级和已添加课程重建课程下拉菜单
function refreshModuleDropdown() {
  var yearKey = selectedYear;

  // 无年级时隐藏模块下拉并重置
  if (!yearKey || !window.AEE_COURSES[yearKey]) {
    selectModule.innerHTML = '<option value="">-- 选择课程 --</option>';
    selectModule.style.display = 'none';
    selectModule.disabled = false;
    labelModule.style.display = 'none';
    moduleSemester.style.display = 'none';
    moduleSemester.textContent = '';
    return;
  }

  var used    = getUsedTemplateCodes();
  var modules = window.AEE_COURSES[yearKey].modules;

  selectModule.innerHTML = '';
  var availableCount = 0;

  var defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = '-- 选择课程 --';
  selectModule.appendChild(defaultOpt);

  for (var i = 0; i < modules.length; i++) {
    if (!used[modules[i].code]) {
      var opt = document.createElement('option');
      opt.value = i;
      opt.textContent = modules[i].code + '  ' + modules[i].title;
      selectModule.appendChild(opt);
      availableCount++;
    }
  }

  if (availableCount === 0) {
    selectModule.innerHTML = '';
    var fullOpt = document.createElement('option');
    fullOpt.value = '';
    fullOpt.textContent = '该年级课程已全部添加';
    fullOpt.disabled = true;
    selectModule.appendChild(fullOpt);
    selectModule.disabled = true;
  } else {
    selectModule.disabled = false;
  }

  // 重置已选状态和学期信息
  selectModule.value = '';
  moduleSemester.style.display = 'none';
  moduleSemester.textContent = '';

  labelModule.style.display = 'block';
  selectModule.style.display = 'block';
}

// 年级选择更新：同步按钮状态，清空已填字段，刷新下游区域
function onYearChange(yearKey) {
  selectedYear = yearKey;
  var segBtns = document.querySelectorAll('.seg-btn');
  for (var si = 0; si < segBtns.length; si++) {
    segBtns[si].classList.toggle('seg-btn--active', segBtns[si].getAttribute('data-year') === yearKey);
  }
  inputName.value = '';
  inputCredit.value = '';
  refreshModuleDropdown();
  updateTargetSection();
}

// 分段年级按钮：点击选中，再次点击取消选中
// 有课程时切换年级需二次确认，确认后清空当前课程
var yearBtns = document.querySelectorAll('.seg-btn');
for (var bi = 0; bi < yearBtns.length; bi++) {
  yearBtns[bi].addEventListener('click', function () {
    var clicked = this.getAttribute('data-year');
    var newYear = selectedYear === clicked ? '' : clicked;

    if (newYear !== selectedYear && newYear !== '' && courses.length > 0) {
      var ok = confirm('切换年级将清空当前所有课程，是否继续？');
      if (!ok) return;
      courses = [];
      saveToStorage();
    }

    onYearChange(newYear);
  });
}

// 课程下拉变化：自动填入名称和学分，显示学期，聚焦成绩框
selectModule.addEventListener('change', function () {
  var yearKey = selectedYear;
  var idx = this.value;

  if (!yearKey || idx === '') {
    moduleSemester.style.display = 'none';
    moduleSemester.textContent = '';
    return;
  }

  var module = window.AEE_COURSES[yearKey].modules[parseInt(idx)];
  inputName.value   = module.title;
  inputCredit.value = String(module.credits);
  moduleSemester.textContent = '授课学期：' + module.taught;
  moduleSemester.style.display = 'block';
  inputScore.focus();
});

// 更新目标成绩计算区域
function updateTargetSection() {
  var yearKey = selectedYear;

  if (!yearKey || !window.AEE_COURSES[yearKey]) {
    targetNoYear.style.display = 'block';
    targetContent.style.display = 'none';
    return;
  }

  targetNoYear.style.display = 'none';
  targetContent.style.display = 'block';

  var totalCredits = window.AEE_COURSES[yearKey].compulsoryCredits;

  var doneCredits  = 0;
  var weightedSum  = 0;
  for (var i = 0; i < courses.length; i++) {
    var credit = parseFloat(courses[i].credit);
    var score  = parseFloat(courses[i].score);
    doneCredits += credit;
    weightedSum += credit * score;
  }

  var remainingCredits = totalCredits - doneCredits;

  targetTotalCredits.textContent     = totalCredits;
  targetDoneCredits.textContent      = doneCredits;
  targetRemainingCredits.textContent = remainingCredits;

  var targetStr = inputTarget.value.trim();
  if (targetStr === '') {
    targetResult.textContent = '';
    targetResult.className = '';
    return;
  }

  var targetAvg = parseFloat(targetStr);
  if (isNaN(targetAvg) || targetAvg < 0 || targetAvg > 100) {
    targetResult.textContent = '目标平均分必须在 0 到 100 之间';
    targetResult.className = 'error';
    return;
  }

  if (remainingCredits <= 0) {
    var currentAvg = doneCredits > 0 ? weightedSum / doneCredits : 0;
    if (currentAvg >= targetAvg) {
      targetResult.textContent = '已完成全部必修学分，当前平均分 ' + currentAvg.toFixed(2) + ' 已达到目标';
      targetResult.className = 'success';
    } else {
      targetResult.textContent = '已完成全部必修学分，当前平均分 ' + currentAvg.toFixed(2) + ' 未达到目标';
      targetResult.className = 'error';
    }
    return;
  }

  var requiredAvg = (targetAvg * totalCredits - weightedSum) / remainingCredits;

  if (requiredAvg < 0) {
    targetResult.textContent = '剩余课程所需平均分：0（目标已提前达到）';
    targetResult.className = 'success';
  } else if (requiredAvg > 100) {
    targetResult.textContent = '目标无法实现，所需剩余平均分为 ' + requiredAvg.toFixed(2) + ' 分（超过 100）';
    targetResult.className = 'error';
  } else {
    targetResult.textContent = '剩余课程所需平均分：' + requiredAvg.toFixed(2);
    targetResult.className = 'success';
  }
}

// 显示导入操作的结果提示
function showImportMessage(msg, isSuccess) {
  importMessage.textContent = msg;
  importMessage.className = isSuccess ? 'success' : 'error';
}

// 将课程列表导出为 JSON 文件（不含内部 id 字段）
function exportCourses() {
  var exportData = courses.map(function (c) {
    var item = { name: c.name, credit: parseFloat(c.credit), score: parseFloat(c.score) };
    if (c.templateCode) {
      item.templateCode = c.templateCode;
    }
    if (c.year) {
      item.year = c.year;
    }
    return item;
  });
  var blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'courses.json';
  a.click();
  URL.revokeObjectURL(url);
}

// 验证导入数据；返回错误信息，全部合法时返回空字符串
function validateImportData(data) {
  if (!Array.isArray(data)) {
    return '文件格式错误：内容必须是课程数组';
  }
  for (var i = 0; i < data.length; i++) {
    var item = data[i];
    if (typeof item.name !== 'string' || item.name.trim() === '') {
      return '第 ' + (i + 1) + ' 条数据的课程名称无效';
    }
    var credit = parseFloat(item.credit);
    if (isNaN(credit) || credit <= 0) {
      return '第 ' + (i + 1) + ' 条数据的学分无效';
    }
    var score = parseFloat(item.score);
    if (isNaN(score) || score < 0 || score > 100) {
      return '第 ' + (i + 1) + ' 条数据的成绩无效';
    }
  }
  // 检查模板课程不能混合多个年级
  var seenYears = {};
  for (var j = 0; j < data.length; j++) {
    if (typeof data[j].year === 'string' && data[j].year) {
      seenYears[data[j].year] = true;
    }
  }
  if (Object.keys(seenYears).length > 1) {
    return '导入数据包含多个年级的模板课程，不支持混合导入';
  }
  return '';
}

// 从文件读取并导入课程数据
function importCourses(file) {
  var reader = new FileReader();
  reader.onload = function (e) {
    try {
      var data = JSON.parse(e.target.result);
      var error = validateImportData(data);
      if (error !== '') {
        showImportMessage(error, false);
        return;
      }
      cancelEdit();
      courses = data.map(function (item, index) {
        var course = {
          id:     Date.now() + index,
          name:   item.name.trim(),
          credit: String(item.credit),
          score:  String(item.score)
        };
        if (typeof item.templateCode === 'string' && item.templateCode) {
          course.templateCode = item.templateCode;
        }
        if (typeof item.year === 'string' && item.year) {
          course.year = item.year;
        }
        return course;
      });
      // 从导入数据中检测年级，同步年级按钮状态
      var importedYear = '';
      for (var k = 0; k < courses.length; k++) {
        if (courses[k].year) { importedYear = courses[k].year; break; }
      }
      selectedYear = importedYear;
      var importSegBtns = document.querySelectorAll('.seg-btn');
      for (var ks = 0; ks < importSegBtns.length; ks++) {
        importSegBtns[ks].classList.toggle('seg-btn--active',
          importSegBtns[ks].getAttribute('data-year') === importedYear);
      }
      saveToStorage();
      renderList();
      showImportMessage('成功导入 ' + courses.length + ' 门课程', true);
    } catch (e) {
      showImportMessage('文件解析失败，请确认文件为有效 JSON', false);
    }
  };
  reader.readAsText(file);
}

// 进入编辑模式：将指定课程的数据回填到输入框
function startEdit(id) {
  var course = null;
  for (var i = 0; i < courses.length; i++) {
    if (courses[i].id === id) {
      course = courses[i];
      break;
    }
  }
  if (!course) return;

  editingId = id;
  inputName.value   = course.name;
  inputCredit.value = course.credit;
  inputScore.value  = course.score;
  btnAdd.textContent = '保存修改';
  btnCancel.style.display = 'inline-block';
  clearError();
  inputName.focus();
}

// 取消编辑：清空输入框，恢复添加模式
function cancelEdit() {
  editingId = null;
  inputName.value   = '';
  inputCredit.value = '';
  inputScore.value  = '';
  btnAdd.textContent = '添加课程';
  btnCancel.style.display = 'none';
  clearError();
}

// 显示错误提示
function showError(msg) {
  errorMessage.textContent = msg;
}

// 清除错误提示
function clearError() {
  errorMessage.textContent = '';
}

// 验证输入，返回错误信息字符串；全部合法时返回空字符串
function validate(name, credit, score) {
  if (name.trim() === '') {
    return '请输入课程名称';
  }

  if (credit.trim() === '') {
    return '请输入学分';
  }
  if (isNaN(parseFloat(credit)) || credit.trim() === '') {
    return '学分必须是数字';
  }
  if (parseFloat(credit) <= 0) {
    return '学分必须大于 0';
  }

  if (score.trim() === '') {
    return '请输入成绩';
  }
  if (isNaN(parseFloat(score)) || score.trim() === '') {
    return '成绩必须是数字';
  }
  if (parseFloat(score) < 0 || parseFloat(score) > 100) {
    return '成绩必须在 0 到 100 之间';
  }

  return '';
}

// 计算并更新结果区域
function updateResults() {
  var count = courses.length;

  var totalCredits = 0;
  var weightedSum  = 0;

  for (var i = 0; i < courses.length; i++) {
    var credit = parseFloat(courses[i].credit);
    var score  = parseFloat(courses[i].score);
    totalCredits += credit;
    weightedSum  += score * credit;
  }

  resultCount.textContent   = count;
  resultCredits.textContent = totalCredits;

  if (count === 0) {
    resultAverage.textContent = '请添加课程';
  } else {
    resultAverage.textContent = (weightedSum / totalCredits).toFixed(2);
  }
}

// 根据模板课程代码查找授课学期（纯展示用）
function getModuleSemester(templateCode) {
  if (!templateCode || !window.AEE_COURSES) return '';
  var years = Object.keys(window.AEE_COURSES);
  for (var y = 0; y < years.length; y++) {
    var mods = window.AEE_COURSES[years[y]].modules;
    for (var m = 0; m < mods.length; m++) {
      if (mods[m].code === templateCode) return mods[m].taught;
    }
  }
  return '';
}

// 将课程数组渲染到页面列表
function renderList() {
  // 清空当前列表内容
  courseList.innerHTML = '';

  if (courses.length === 0) {
    emptyTip.style.display = 'block';
    updateResults();
    updateTargetSection();
    refreshModuleDropdown();
    return;
  }

  emptyTip.style.display = 'none';

  // 逐条生成列表项
  for (var i = 0; i < courses.length; i++) {
    var course = courses[i];

    var li = document.createElement('li');

    var infoDiv = document.createElement('div');
    infoDiv.className = 'course-info';

    var nameSpan = document.createElement('span');
    nameSpan.className = 'course-name';
    nameSpan.textContent = course.name;
    infoDiv.appendChild(nameSpan);

    var metaDiv = document.createElement('div');
    metaDiv.className = 'course-meta';

    if (course.templateCode) {
      var codeSpan = document.createElement('span');
      codeSpan.className = 'course-code';
      codeSpan.textContent = course.templateCode;
      metaDiv.appendChild(codeSpan);
    }

    var creditSpan = document.createElement('span');
    creditSpan.className = 'course-credit';
    creditSpan.textContent = course.credit + ' 学分';
    metaDiv.appendChild(creditSpan);

    var scoreSpan = document.createElement('span');
    scoreSpan.className = 'course-score';
    scoreSpan.textContent = course.score + ' 分';
    metaDiv.appendChild(scoreSpan);

    var semester = getModuleSemester(course.templateCode);
    if (semester) {
      var taughtSpan = document.createElement('span');
      taughtSpan.className = 'course-taught';
      taughtSpan.textContent = semester;
      metaDiv.appendChild(taughtSpan);
    }

    infoDiv.appendChild(metaDiv);
    li.appendChild(infoDiv);

    var btnGroup = document.createElement('span');
    btnGroup.className = 'btn-group';

    var btnEdit = document.createElement('button');
    btnEdit.textContent = '编辑';
    btnEdit.className = 'btn-edit';
    btnEdit.setAttribute('data-id', course.id);
    btnEdit.addEventListener('click', function () {
      startEdit(parseInt(this.getAttribute('data-id')));
    });

    var btnDelete = document.createElement('button');
    btnDelete.textContent = '删除';
    btnDelete.className = 'btn-delete';
    btnDelete.setAttribute('data-id', course.id);
    btnDelete.addEventListener('click', function () {
      var id = parseInt(this.getAttribute('data-id'));
      courses = courses.filter(function (c) { return c.id !== id; });
      saveToStorage();
      renderList();
    });

    btnGroup.appendChild(btnEdit);
    btnGroup.appendChild(btnDelete);
    li.appendChild(btnGroup);
    courseList.appendChild(li);
  }

  updateResults();
  updateTargetSection();
  refreshModuleDropdown();
}

// 点击"添加课程"按钮
btnAdd.addEventListener('click', function () {
  var name   = inputName.value;
  var credit = inputCredit.value;
  var score  = inputScore.value;

  var error = validate(name, credit, score);
  if (error !== '') {
    showError(error);
    return;
  }

  clearError();

  if (editingId !== null) {
    // 保存对已有课程的修改
    for (var i = 0; i < courses.length; i++) {
      if (courses[i].id === editingId) {
        courses[i].name   = name.trim();
        courses[i].credit = credit;
        courses[i].score  = score;
        break;
      }
    }
    editingId = null;
    btnAdd.textContent = '添加课程';
    btnCancel.style.display = 'none';
  } else {
    // 构造一条新课程数据，id 用时间戳保证唯一
    var course = {
      id:     Date.now(),
      name:   name.trim(),
      credit: credit,
      score:  score
    };
    // 若来自年级模板，记录课程代码和所属年级
    var selectedModuleIdx = selectModule.value;
    if (selectedYear && selectedModuleIdx !== '' && window.AEE_COURSES[selectedYear]) {
      course.templateCode = window.AEE_COURSES[selectedYear].modules[parseInt(selectedModuleIdx)].code;
      course.year = selectedYear;
    }
    courses.push(course);
  }

  saveToStorage();
  renderList();

  // 清空输入框
  inputName.value   = '';
  inputCredit.value = '';
  inputScore.value  = '';

  // 重置课程下拉（年级保持，可继续选下一门课）
  selectModule.value = '';
  moduleSemester.style.display = 'none';
  moduleSemester.textContent = '';
});

// 点击"取消编辑"按钮
btnCancel.addEventListener('click', function () {
  cancelEdit();
});

// 目标平均分输入时实时重新计算
inputTarget.addEventListener('input', function () {
  updateTargetSection();
});

// 点击"导出课程"按钮
btnExport.addEventListener('click', function () {
  exportCourses();
});

// 点击"导入课程"按钮，触发文件选择框
btnImportTrigger.addEventListener('click', function () {
  inputImport.value = '';
  inputImport.click();
});

// 选择文件后执行导入
inputImport.addEventListener('change', function () {
  if (this.files.length > 0) {
    importCourses(this.files[0]);
  }
});

// 点击"清空全部"按钮
document.getElementById('btn-clear').addEventListener('click', function () {
  courses = [];
  saveToStorage();
  renderList();
});

// 页面初始渲染：先从 localStorage 恢复数据，再渲染
loadFromStorage();
renderList();

// 课程列表，运行时保存在内存中，同时持久化到 localStorage
var courses = [];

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
var courseList     = document.getElementById('course-list');
var emptyTip       = document.getElementById('empty-tip');
var resultCount    = document.getElementById('result-count');
var resultCredits  = document.getElementById('result-credits');
var resultAverage  = document.getElementById('result-average');
var errorMessage   = document.getElementById('error-message');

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

// 将课程数组渲染到页面列表
function renderList() {
  // 清空当前列表内容
  courseList.innerHTML = '';

  if (courses.length === 0) {
    emptyTip.style.display = 'block';
    updateResults();
    return;
  }

  emptyTip.style.display = 'none';

  // 逐条生成列表项
  for (var i = 0; i < courses.length; i++) {
    var course = courses[i];

    var li = document.createElement('li');
    li.textContent = course.name + '　学分：' + course.credit + '　成绩：' + course.score;

    var btnDelete = document.createElement('button');
    btnDelete.textContent = '删除';
    btnDelete.setAttribute('data-id', course.id);

    // 点击删除按钮，根据 id 从数组中移除该课程
    btnDelete.addEventListener('click', function () {
      var id = parseInt(this.getAttribute('data-id'));
      courses = courses.filter(function (c) { return c.id !== id; });
      saveToStorage();
      renderList();
    });

    li.appendChild(btnDelete);
    courseList.appendChild(li);
  }

  updateResults();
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

  // 构造一条课程数据，id 用时间戳保证唯一
  var course = {
    id:     Date.now(),
    name:   name.trim(),
    credit: credit,
    score:  score
  };

  courses.push(course);
  saveToStorage();
  renderList();

  // 清空输入框
  inputName.value   = '';
  inputCredit.value = '';
  inputScore.value  = '';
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

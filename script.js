// 课程列表，保存在内存中，刷新页面后清空
var courses = [];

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

    // 删除按钮（功能在阶段4实现）
    var btnDelete = document.createElement('button');
    btnDelete.textContent = '删除';
    btnDelete.setAttribute('data-id', course.id);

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

  // 构造一条课程数据，id 用时间戳保证唯一
  var course = {
    id:     Date.now(),
    name:   name,
    credit: credit,
    score:  score
  };

  courses.push(course);
  renderList();

  // 清空输入框
  inputName.value   = '';
  inputCredit.value = '';
  inputScore.value  = '';
});

// 页面初始渲染
renderList();

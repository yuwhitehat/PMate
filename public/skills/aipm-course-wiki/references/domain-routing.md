# Knowledge Domain Routing

- 问课程在哪讲：Course，返回 CourseLocator。
- 问课程为什么这样讲：Course，转 `$aipm-course-qa`。
- 问有没有案例：转 Cases，不读 Course 全文。
- 问方法的业界出处：转 Methodology source-card。
- 要推进真实项目：停止课程链，转 `$six-d-project`。

一次请求只有一个主知识域，跨域引用不能覆盖主域权威。


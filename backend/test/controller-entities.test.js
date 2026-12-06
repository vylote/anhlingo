const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ApiResponse = require('../src/common/api-response');
const { ErrorCode } = require('../src/common/error-code');

function loadController(filename, fail = false) {
  const module = { exports: {} };
  const calls = [];
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/controllers', filename), 'utf8'), {
    module,
    require(id) {
      if (id.endsWith('/api-response')) return ApiResponse;
      if (id.endsWith('/error-code')) return { ErrorCode };
      if (id.endsWith('/app.exception')) return require('../src/exceptions/app.exception');
      return new Proxy({}, { get: (_, method) => async (...args) => {
        if (fail) throw new Error('service failure');
        calls.push({ method, args });
        return { ok: true };
      } });
    },
  });
  return { controller: module.exports, calls };
}

const cases = [
  ['user.controller.js', 'getUsers', 'getUsers'],
  ['user.controller.js', 'getUserStats', 'getUserStats'],
  ['user.controller.js', 'updateUserRole', 'updateUserRole'],
  ['role.controller.js', 'getRoles', 'findAll'],
  ['topic.controller.js', 'getTopics', 'getAllTopics'],
  ['exam.controller.js', 'getManagedExams', 'getExams'],
  ['exam.controller.js', 'getManagedExamDetail', 'getExamDetail'],
  ['exam.controller.js', 'generateExam', 'generateExam'],
  ['exam.controller.js', 'deleteExam', 'deleteExam'],
  ['permission.controller.js', 'getRolePermissionsData', 'getRolePermissionsData'],
  ['permission.controller.js', 'updateRolePermissions', 'updateRolePermissions'],
  ['system-setting.controller.js', 'getSettings', 'getAllForAdmin'],
  ['system-setting.controller.js', 'updateSettings', 'updateSettings'],
  ['system-setting.controller.js', 'resetDefaults', 'resetToDefaults'],
];

for (const [filename, method, serviceMethod] of cases) {
  test(`${filename}: ${method} preserves service dispatch and error forwarding`, async () => {
    const req = { query: { page: '2', limit: '5' }, params: { id: '3', roleId: '2' }, body: { role_id: 2, permissionIds: [1], settings: [] }, user: { id: 1 } };
    let data;
    let status;
    const res = { status(value) { status = value; return this; }, json(value) { data = value; return this; } };
    const { controller, calls } = loadController(filename);
    await controller[method](req, res, (error) => { throw error; });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, serviceMethod);
    assert.equal(status, method === 'generateExam' ? 201 : 200);
    assert.ok(data);
    let error;
    const failing = loadController(filename, true).controller;
    await failing[method](req, res, (value) => { error = value; });
    assert.equal(error.message, 'service failure');
  });
}

test('admin routes keep entity handlers behind authentication and ADMIN authorization', () => {
  const routes = [];
  const router = { use: (...handlers) => routes.push({ method: 'use', handlers }) };
  for (const method of ['get', 'post', 'put', 'delete']) {
    router[method] = (url, handler) => routes.push({ method, url, handler });
  }
  const controllers = new Map();
  const auth = () => {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/routes/admin.routes.js'), 'utf8'), {
    module: { exports: {} },
    require(id) {
      if (id === 'express') return { Router: () => router };
      if (id.endsWith('/auth.middleware')) return auth;
      if (id.endsWith('/app.exception')) return require('../src/exceptions/app.exception');
      if (id.endsWith('/error-code')) return { ErrorCode };
      const filename = path.basename(id) + '.js';
      assert.ok(!filename.startsWith('admin-'));
      if (!controllers.has(filename)) controllers.set(filename, loadController(filename).controller);
      return controllers.get(filename);
    },
  });
  assert.equal(routes[0].method, 'use');
  assert.equal(routes[0].handlers[0], auth);
  const authorize = routes[0].handlers[1];
  let denied;
  authorize({ user: { role: 'STUDENT' } }, {}, (error) => { denied = error; });
  assert.equal(denied.errorCode, ErrorCode.UNAUTHORIZED);
  let accepted = false;
  authorize({ user: { role: 'ADMIN' } }, {}, (error) => { assert.equal(error, undefined); accepted = true; });
  assert.equal(accepted, true);
  const expected = [
    ['get', '/users', 'user.controller.js', 'getUsers'],
    ['get', '/users/stats', 'user.controller.js', 'getUserStats'],
    ['get', '/roles', 'role.controller.js', 'getRoles'],
    ['put', '/users/:id/role', 'user.controller.js', 'updateUserRole'],
    ['get', '/role-permissions', 'permission.controller.js', 'getRolePermissionsData'],
    ['put', '/role-permissions/:roleId', 'permission.controller.js', 'updateRolePermissions'],
    ['get', '/topics', 'topic.controller.js', 'getTopics'],
    ['get', '/exams', 'exam.controller.js', 'getManagedExams'],
    ['get', '/exams/:id', 'exam.controller.js', 'getManagedExamDetail'],
    ['post', '/exams/generate', 'exam.controller.js', 'generateExam'],
    ['delete', '/exams/:id', 'exam.controller.js', 'deleteExam'],
    ['get', '/settings', 'system-setting.controller.js', 'getSettings'],
    ['put', '/settings', 'system-setting.controller.js', 'updateSettings'],
    ['post', '/settings/reset', 'system-setting.controller.js', 'resetDefaults'],
  ];
  assert.equal(routes.length, expected.length + 1);
  for (const [method, url, file, handler] of expected) {
    const route = routes.find((entry) => entry.method === method && entry.url === url);
    assert.equal(route?.handler, controllers.get(file)[handler], `${method} ${url}`);
  }
});

const {
  test
} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {
  createRequire
} = require('node:module');
const servicePath = path.resolve(__dirname, '../src/services/auth.service.js');
const serviceRequire = createRequire(servicePath);
const {
  ErrorCode
} = serviceRequire('../common/error-code');
const {
  USERNAME_REGEX
} = serviceRequire('../constants/auth.constants');
const validNames = ['abcdef', 'Abc123', 'a12345', 'ABCDEF', 'User1234567890'];
const invalidNames = ['', 'abcde', '123456', '1abcde', '_abcde', 'abc_de', 'abc-de', 'abc.de', 'abc@de', ' abcdef', 'abcdef ', 'abcdef\n', 'abcdef\r\n', 'abcdef\u2028', 'nguyễn', '用户123456', 'Abcd😀', null, 123456, {}];
function loadService() {
  let downstreamCalls = 0;
  const module = {
    exports: {}
  };
  vm.runInNewContext(fs.readFileSync(servicePath, 'utf8'), {
    module,
    process: {
      env: {}
    },
    require(id) {
      if (id === './system-setting.service') {
        return {
          get: async () => {
            downstreamCalls += 1;
            return false;
          }
        };
      }
      if (['../constants/auth.constants', '../common/error-code', '../exceptions/app.exception'].includes(id)) {
        return serviceRequire(id);
      }
      return {};
    }
  }, {
    filename: servicePath
  });
  return {
    service: module.exports,
    calls: () => downstreamCalls
  };
}
test('username policy accepts letters and digits and rejects malformed values', () => {
  for (const name of validNames) assert.equal(USERNAME_REGEX.test(name), true, name);
  for (const name of invalidNames.filter(value => typeof value === 'string')) {
    assert.equal(USERNAME_REGEX.test(name), false, JSON.stringify(name));
  }
});
test('registration rejects invalid usernames before any downstream access', async () => {
  const {
    service,
    calls
  } = loadService();
  for (const username of invalidNames) {
    await assert.rejects(service.registerUser({
      username,
      email: 'user@example.com',
      password: 'Valid123!'
    }), error => error.errorCode === ErrorCode.INVALID_DATA && error.message.includes('Tên đăng nhập'));
  }
  assert.equal(calls(), 0);
});
test('valid usernames pass validation and reach the registration setting check', async () => {
  const {
    service,
    calls
  } = loadService();
  for (const username of validNames) {
    await assert.rejects(service.registerUser({
      username,
      email: 'user@example.com',
      password: 'Valid123!'
    }), error => error.errorCode === ErrorCode.UNAUTHORIZED);
  }
  assert.equal(calls(), validNames.length);
});

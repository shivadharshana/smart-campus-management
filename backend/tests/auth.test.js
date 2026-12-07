const assert = require("assert");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const { app } = require("../server");
const { User } = require("../models/User");

const runTests = async () => {
  await connectDB();

  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/auth`;
  const runId = Date.now();
  const createdIds = [];

  const postJson = async (endpoint, body, token) => {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return { status: res.status, data };
  };

  const getJson = async (endpoint, token) => {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${endpoint}`, { headers });
    const data = await res.json();
    return { status: res.status, data };
  };

  try {
    const studentId = `TEST_STU_${runId}`;
    const studentEmail = `test.stu.${runId}@example.edu`;
    const facultyId = `TEST_FAC_${runId}`;
    const facultyEmail = `test.fac.${runId}@example.edu`;
    const admin1Id = `TEST_ADM1_${runId}`;
    const admin1Email = `test.adm1.${runId}@example.edu`;
    const admin2Id = `TEST_ADM2_${runId}`;
    const admin2Email = `test.adm2.${runId}@example.edu`;
    const dummyPass = "TestPass#2026";

    // 1. Successful student registration
    const regStudent = await postJson("/register", {
      fullName: "Dummy Student",
      institutionalId: studentId,
      email: studentEmail,
      password: dummyPass,
      role: "student",
      department: "Computer Science",
    });
    assert.strictEqual(regStudent.status, 201, "Expected 201 for student registration");
    assert.strictEqual(regStudent.data.success, true);
    assert.ok(regStudent.data.token, "Expected JWT token on registration");
    assert.strictEqual(regStudent.data.user.role, "student");
    assert.strictEqual(regStudent.data.user.password, undefined, "Password must not be returned");
    createdIds.push(regStudent.data.user.id);
    console.log("PASS [1/11]: Successful student registration (201, JWT issued, password omitted)");

    // Verify password is stored hashed in MongoDB
    const dbStudent = await User.findById(regStudent.data.user.id).select("+password");
    assert.ok(dbStudent.password !== dummyPass, "Password must be hashed in DB");
    assert.ok(dbStudent.password.startsWith("$2"), "Expected bcrypt hash prefix");
    console.log("PASS [2/11]: Password stored as bcrypt hash in MongoDB");

    // 2. Public registration must block admin role
    const regAdminBlocked = await postJson("/register", {
      fullName: "Blocked Admin",
      institutionalId: `TEST_BLK_${runId}`,
      email: `test.blk.${runId}@example.edu`,
      password: dummyPass,
      role: "admin",
    });
    assert.strictEqual(regAdminBlocked.status, 403, "Expected 403 blocking public admin signup");
    console.log("PASS [3/11]: Public admin registration blocked (403)");

    // 3. Duplicate institutional ID
    const dupId = await postJson("/register", {
      fullName: "Duplicate ID User",
      institutionalId: studentId.toLowerCase(),
      email: `other.${runId}@example.edu`,
      password: dummyPass,
      role: "student",
    });
    assert.strictEqual(dupId.status, 409, "Expected 409 for duplicate institutional ID");
    console.log("PASS [4/11]: Duplicate institutional ID rejected (409)");

    // 4. Duplicate email
    const dupEmail = await postJson("/register", {
      fullName: "Duplicate Email User",
      institutionalId: `TEST_OTHER_${runId}`,
      email: studentEmail.toUpperCase(),
      password: dummyPass,
      role: "student",
    });
    assert.strictEqual(dupEmail.status, 409, "Expected 409 for duplicate email");
    console.log("PASS [5/11]: Duplicate email rejected (409)");

    // 5. Successful login by institutional ID (and ensure client-supplied role is ignored)
    const loginById = await postJson("/login", {
      identifier: studentId.toLowerCase(),
      password: dummyPass,
      role: "admin",
    });
    assert.strictEqual(loginById.status, 200, "Expected 200 on login by ID");
    assert.ok(loginById.data.token);
    assert.strictEqual(loginById.data.user.role, "student", "Role must come from DB");
    assert.strictEqual(loginById.data.user.institutionalId, studentId);
    assert.strictEqual(loginById.data.user.password, undefined);
    console.log("PASS [6/11]: Login via institutional ID succeeded & ignored spoofed role (200)");

    // 6. Successful login by email
    const loginByEmail = await postJson("/login", {
      identifier: studentEmail,
      password: dummyPass,
    });
    assert.strictEqual(loginByEmail.status, 200, "Expected 200 on login by email");
    console.log("PASS [7/11]: Login via institutional email succeeded (200)");

    // 7. Incorrect password
    const wrongPass = await postJson("/login", {
      identifier: studentEmail,
      password: "WrongPassword123",
    });
    assert.strictEqual(wrongPass.status, 401, "Expected 401 for incorrect password");
    console.log("PASS [8/11]: Incorrect password rejected (401)");

    // 8. Unknown account
    const unknownUser = await postJson("/login", {
      identifier: `UNKNOWN_${runId}@example.edu`,
      password: dummyPass,
    });
    assert.strictEqual(unknownUser.status, 401, "Expected 401 for unknown account");
    console.log("PASS [9/11]: Unknown account rejected (401)");

    // 9. Fetch authenticated profile & test invalid/missing JWT
    const meValid = await getJson("/me", loginById.data.token);
    assert.strictEqual(meValid.status, 200, "Expected 200 for /me with valid JWT");
    assert.strictEqual(meValid.data.user.institutionalId, studentId);
    assert.strictEqual(meValid.data.user.password, undefined);

    const meInvalid = await getJson("/me", "invalid.jwt.token");
    assert.strictEqual(meInvalid.status, 401, "Expected 401 for invalid JWT");

    const meMissing = await getJson("/me");
    assert.strictEqual(meMissing.status, 401, "Expected 401 for missing JWT");
    console.log("PASS [10/11]: /me returns profile for valid JWT (200) & rejects invalid/missing JWT (401)");

    // 10. Role-based authorization checks
    const regFaculty = await postJson("/register", {
      fullName: "Dummy Faculty",
      institutionalId: facultyId,
      email: facultyEmail,
      password: dummyPass,
      role: "faculty",
      department: "Mathematics",
    });
    assert.strictEqual(regFaculty.status, 201);
    createdIds.push(regFaculty.data.user.id);

    const studentTriesAdmin = await postJson(
      "/provision-admin",
      {
        fullName: "Should Fail",
        institutionalId: admin2Id,
        email: admin2Email,
        password: dummyPass,
      },
      loginById.data.token
    );
    assert.strictEqual(studentTriesAdmin.status, 403, "Student must get 403 on admin route");

    const facultyTriesAdmin = await postJson(
      "/provision-admin",
      {
        fullName: "Should Fail",
        institutionalId: admin2Id,
        email: admin2Email,
        password: dummyPass,
      },
      regFaculty.data.token
    );
    assert.strictEqual(facultyTriesAdmin.status, 403, "Faculty must get 403 on admin route");

    // Protected admin provisioning using an admin created directly via model (simulating CLI script)
    const admin1 = await User.create({
      fullName: "Dummy Admin One",
      institutionalId: admin1Id,
      email: admin1Email,
      password: dummyPass,
      role: "admin",
      department: "Administration",
    });
    createdIds.push(admin1._id.toString());

    const adminLogin = await postJson("/login", {
      identifier: admin1Id,
      password: dummyPass,
    });
    assert.strictEqual(adminLogin.status, 200);
    assert.strictEqual(adminLogin.data.user.role, "admin");

    const adminProvisionsAdmin = await postJson(
      "/provision-admin",
      {
        fullName: "Dummy Admin Two",
        institutionalId: admin2Id,
        email: admin2Email,
        password: dummyPass,
      },
      adminLogin.data.token
    );
    assert.strictEqual(adminProvisionsAdmin.status, 201, "Admin should provision admin (201)");
    assert.strictEqual(adminProvisionsAdmin.data.user.role, "admin");
    createdIds.push(adminProvisionsAdmin.data.user.id);
    console.log("PASS [11/11]: Role-based authorization enforced (student/faculty 403, admin 201)");
  } finally {
    if (createdIds.length > 0) {
      await User.deleteMany({ _id: { $in: createdIds } });
    }
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    console.log("Cleaned up all temporary dummy test accounts.");
  }
};

runTests()
  .then(() => {
    console.log("ALL AUTHENTICATION TESTS PASSED!");
    process.exit(0);
  })
  .catch((err) => {
    console.error("TEST FAILED:", err);
    process.exit(1);
  });

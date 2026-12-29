package com.gestionstages.backend;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.gestionstages.backend.dto.Requests.*;
import com.gestionstages.backend.entity.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.repository.*;
import com.gestionstages.backend.service.*;
import java.io.ByteArrayOutputStream;
import java.util.*;
import org.apache.pdfbox.pdmodel.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class BackendApplicationTests {
  @Autowired MockMvc mvc;
  @Autowired UserService userService;
  @Autowired UserRepository users;
  @Autowired InternshipRepository internships;
  @Autowired InternshipOfferRepository offers;
  @Autowired ApplicationRepository applications;
  String admin, company, otherCompany, student, otherStudent, supervisor, otherSupervisor;
  long adminId, companyId, studentId, supervisorId;
  static final String PASSWORD = "Testing-Password-2026";
  static final String SECRET = Base64.getEncoder().encodeToString(randomBytes());

  static byte[] randomBytes() {
    byte[] b = new byte[32];
    new java.security.SecureRandom().nextBytes(b);
    return b;
  }

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry p) {
    p.add("app.jwt.secret", () -> SECRET);
  }

  @BeforeAll
  void fixture() throws Exception {
    adminId = create("admin", Role.ADMIN);
    companyId = create("company", Role.COMPANY);
    create("other-company", Role.COMPANY);
    studentId = create("student", Role.STUDENT);
    create("other-student", Role.STUDENT);
    supervisorId = create("supervisor", Role.SUPERVISOR);
    create("other-supervisor", Role.SUPERVISOR);
    admin = login("admin");
    company = login("company");
    otherCompany = login("other-company");
    student = login("student");
    otherStudent = login("other-student");
    supervisor = login("supervisor");
    otherSupervisor = login("other-supervisor");
  }

  long create(String name, Role role) {
    return userService
        .create(new Register(name + "@example.invalid", PASSWORD, name, role), AccountStatus.ACTIVE)
        .getId();
  }

  String login(String name) throws Exception {
    return str(
        call(
            "POST",
            "/api/auth/login",
            null,
            "{\"email\":\"" + name + "@example.invalid\",\"password\":\"" + PASSWORD + "\"}",
            200),
        "accessToken");
  }

  String call(String method, String path, String token, String body, int expected)
      throws Exception {
    var req = request(org.springframework.http.HttpMethod.valueOf(method), path);
    if (token != null) req.header("Authorization", "Bearer " + token);
    if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(body);
    return mvc.perform(req)
        .andExpect(status().is(expected))
        .andReturn()
        .getResponse()
        .getContentAsString();
  }

  static String str(String json, String key) {
    return com.jayway.jsonpath.JsonPath.read(json, "$." + key);
  }

  static long id(String json) {
    return ((Number) com.jayway.jsonpath.JsonPath.read(json, "$.id")).longValue();
  }

  static String offerBody() {
    return "{\"title\":\"Java PFE\",\"description\":\"Backend development\",\"location\":\"Ville fictive\",\"specialization\":\"Java\",\"deadline\":\""
        + java.time.LocalDate.now().plusMonths(1)
        + "\"}";
  }

  long newOffer(String token) throws Exception {
    return id(call("POST", "/api/offers", token, offerBody(), 201));
  }

  void decision(String path, String token, String status, int expected) throws Exception {
    call("PATCH", path, token, "{\"status\":\"" + status + "\"}", expected);
  }

  byte[] pdf() throws Exception {
    try (var doc = new PDDocument();
        var out = new ByteArrayOutputStream()) {
      doc.addPage(new PDPage());
      doc.save(out);
      return out.toByteArray();
    }
  }

  void upload(String token, byte[] bytes, String type, int expected) throws Exception {
    mvc.perform(
            multipart("/api/resumes/me")
                .file(new MockMultipartFile("file", "cv.pdf", type, bytes))
                .with(
                    r -> {
                      r.setMethod("PUT");
                      return r;
                    })
                .header("Authorization", "Bearer " + token))
        .andExpect(status().is(expected));
  }

  @Test
  void completeBusinessWorkflowAndOwnership() throws Exception {
    long pending =
        id(
            call(
                "POST",
                "/api/auth/register",
                null,
                "{\"email\":\"pending@example.invalid\",\"password\":\""
                    + PASSWORD
                    + "\",\"name\":\"Pending\",\"role\":\"STUDENT\"}",
                201));
    call(
        "POST",
        "/api/auth/login",
        null,
        "{\"email\":\"pending@example.invalid\",\"password\":\"" + PASSWORD + "\"}",
        401);
    decision("/api/admin/users/" + pending + "/status", admin, "ACTIVE", 200);
    decision("/api/admin/users/" + pending + "/status", admin, "ACTIVE", 409);
    String pendingToken = login("pending");
    decision("/api/admin/users/" + pending + "/status", admin, "DISABLED", 200);
    call("GET", "/api/users/me", pendingToken, null, 401);
    decision("/api/admin/users/" + pending + "/status", admin, "ACTIVE", 200);
    call("GET", "/api/users/me", pendingToken, null, 401);
    long rejected = create("reject-me", Role.STUDENT);
    decision("/api/admin/users/" + rejected + "/status", admin, "REJECTED", 409);
    decision("/api/admin/users/" + adminId + "/status", admin, "DISABLED", 409);
    call(
        "POST",
        "/api/admin/supervisors",
        admin,
        "{\"email\":\"new-supervisor@example.invalid\",\"password\":\""
            + PASSWORD
            + "\",\"name\":\"Encadrant\",\"role\":\"SUPERVISOR\"}",
        201);
    call(
        "POST",
        "/api/admin/supervisors",
        admin,
        "{\"email\":\"no@example.invalid\",\"password\":\""
            + PASSWORD
            + "\",\"name\":\"No\",\"role\":\"ADMIN\"}",
        403);
    for (String route : new String[] {"/api/students/me", "/api/users/me"}) {
      call("GET", route, student, null, 200);
      call(
          "PUT",
          route,
          student,
          "{\"name\":\"Student updated\",\"school\":\"School\",\"specialization\":\"Java\"}",
          200);
    }
    call(
        "PUT",
        "/api/companies/me",
        company,
        "{\"name\":\"Company updated\",\"sector\":\"IT\",\"website\":\"https://example.invalid\",\"address\":\"Fictional\"}",
        200);
    call(
        "PUT",
        "/api/supervisors/me",
        supervisor,
        "{\"name\":\"Supervisor updated\",\"department\":\"IT\"}",
        200);
    call("GET", "/api/companies/me", company, null, 200);
    call("GET", "/api/supervisors/me", supervisor, null, 200);
    call("GET", "/api/students/me", company, null, 403);
    long offer = newOffer(company);
    call("PUT", "/api/offers/" + offer, otherCompany, offerBody(), 403);
    call("PUT", "/api/offers/" + offer, company, offerBody(), 200);
    call("GET", "/api/offers/" + offer, student, null, 403);
    call("GET", "/api/offers/" + offer, company, null, 200);
    decision("/api/admin/offers/" + offer + "/status", admin, "REJECTED", 200);
    call("POST", "/api/offers/" + offer + "/submit", company, null, 200);
    call("POST", "/api/offers/" + offer + "/submit", company, null, 409);
    decision("/api/admin/offers/" + offer + "/status", admin, "PUBLISHED", 200);
    decision("/api/admin/offers/" + offer + "/status", admin, "PUBLISHED", 409);
    call(
        "GET",
        "/api/offers?q=Java&location=Ville&specialization=Java&status=PUBLISHED",
        student,
        null,
        200);
    call("GET", "/api/offers?mine=true", company, null, 200);
    call("GET", "/api/admin/offers?status=PUBLISHED", admin, null, 200);
    call("POST", "/api/applications", student, "{\"offerId\":" + offer + "}", 409);
    upload(student, pdf(), "application/pdf", 200);
    upload(student, pdf(), "application/pdf", 200);
    upload(otherStudent, pdf(), "application/pdf", 200);
    call("GET", "/api/resumes/students/" + studentId, student, null, 200);
    call("GET", "/api/resumes/students/" + studentId, otherStudent, null, 403);
    call("GET", "/api/resumes/students/" + studentId, company, null, 403);
    long application =
        id(
            call(
                "POST",
                "/api/applications",
                student,
                "{\"offerId\":" + offer + ",\"motivation\":\"Motivated\"}",
                201));
    call("POST", "/api/applications", student, "{\"offerId\":" + offer + "}", 409);
    call("GET", "/api/applications/" + application, otherStudent, null, 403);
    call("GET", "/api/applications/" + application, otherCompany, null, 403);
    call("GET", "/api/applications/" + application, company, null, 200);
    call("GET", "/api/applications/" + application, admin, null, 200);
    call("GET", "/api/resumes/students/" + studentId + "/download", company, null, 200);
    call("GET", "/api/resumes/students/" + studentId, otherCompany, null, 403);
    call("GET", "/api/resumes/students/" + studentId, admin, null, 200);
    decision("/api/applications/" + application + "/status", otherCompany, "ACCEPTED", 403);
    decision("/api/applications/" + application + "/status", company, "PENDING", 409);
    for (String token : new String[] {student, company, admin})
      call("GET", "/api/applications?status=PENDING&offerId=" + offer, token, null, 200);
    decision("/api/applications/" + application + "/status", company, "ACCEPTED", 200);
    decision("/api/applications/" + application + "/status", student, "WITHDRAWN", 409);
    Internship internship =
        internships.findAll().stream()
            .filter(i -> i.getActiveStudentId() != null && i.getActiveStudentId().equals(studentId))
            .findFirst()
            .orElseThrow();
    long internshipId = internship.getId();
    call("GET", "/api/internships/" + internshipId, student, null, 200);
    call("GET", "/api/internships/" + internshipId, otherStudent, null, 403);
    call("GET", "/api/internships/" + internshipId, supervisor, null, 403);
    decision("/api/internships/" + internshipId + "/status", admin, "IN_PROGRESS", 409);
    call(
        "PATCH",
        "/api/admin/internships/" + internshipId + "/supervisor",
        admin,
        "{\"supervisorId\":" + companyId + "}",
        409);
    call(
        "PATCH",
        "/api/admin/internships/" + internshipId + "/supervisor",
        admin,
        "{\"supervisorId\":" + supervisorId + "}",
        200);
    call("GET", "/api/internships/" + internshipId, supervisor, null, 200);
    call("GET", "/api/supervisors/me/students", supervisor, null, 200);
    call("GET", "/api/resumes/students/" + studentId, supervisor, null, 200);
    call("GET", "/api/resumes/students/" + studentId, otherSupervisor, null, 403);
    for (String token : new String[] {student, supervisor, admin})
      call("GET", "/api/internships?status=NOT_STARTED", token, null, 200);
    decision("/api/internships/" + internshipId + "/status", otherSupervisor, "IN_PROGRESS", 403);
    decision("/api/internships/" + internshipId + "/status", supervisor, "COMPLETED", 409);
    call(
        "POST",
        "/api/internships/" + internshipId + "/follow-ups",
        supervisor,
        "{\"observation\":\"Progress satisfactory\"}",
        201);
    call("GET", "/api/internships/" + internshipId + "/follow-ups", student, null, 200);
    call(
        "POST",
        "/api/internships/" + internshipId + "/follow-ups",
        otherSupervisor,
        "{\"observation\":\"Forbidden\"}",
        403);
    decision("/api/internships/" + internshipId + "/status", supervisor, "IN_PROGRESS", 200);
    long another = newOffer(company);
    decision("/api/admin/offers/" + another + "/status", admin, "PUBLISHED", 200);
    call("POST", "/api/applications", student, "{\"offerId\":" + another + "}", 409);
    long withdrawn =
        id(call("POST", "/api/applications", otherStudent, "{\"offerId\":" + another + "}", 201));
    decision("/api/applications/" + withdrawn + "/status", otherStudent, "WITHDRAWN", 200);
    long rejectionOffer = newOffer(company);
    decision("/api/admin/offers/" + rejectionOffer + "/status", admin, "PUBLISHED", 200);
    long rejectApplication =
        id(
            call(
                "POST",
                "/api/applications",
                otherStudent,
                "{\"offerId\":" + rejectionOffer + "}",
                201));
    decision("/api/applications/" + rejectApplication + "/status", company, "REJECTED", 200);
    decision("/api/internships/" + internshipId + "/status", supervisor, "COMPLETED", 200);
    assertNull(internships.findById(internshipId).orElseThrow().getActiveStudentId());
    call(
        "POST",
        "/api/internships/" + internshipId + "/follow-ups",
        supervisor,
        "{\"observation\":\"Late\"}",
        409);
    call(
        "PATCH",
        "/api/admin/internships/" + internshipId + "/supervisor",
        admin,
        "{\"supervisorId\":" + supervisorId + "}",
        409);
    call("DELETE", "/api/offers/" + offer, company, null, 409);
    decision("/api/offers/" + offer + "/status", company, "CLOSED", 200);
    call("PUT", "/api/offers/" + offer, company, offerBody(), 409);
    call("POST", "/api/applications", otherStudent, "{\"offerId\":" + offer + "}", 409);
    call("DELETE", "/api/offers/" + offer, company, null, 409);
    long deletable = newOffer(company);
    call("DELETE", "/api/offers/" + deletable, otherCompany, null, 403);
    call("DELETE", "/api/offers/" + deletable, company, null, 204);
    call("GET", "/api/admin/users?q=example&role=STUDENT&status=ACTIVE", admin, null, 200);
    call("GET", "/api/admin/applications?status=ACCEPTED", admin, null, 200);
    call("GET", "/api/admin/statistics", admin, null, 200);
    call("DELETE", "/api/resumes/me", student, null, 204);
    call("DELETE", "/api/resumes/me", student, null, 404);
  }

  @Test
  void authenticationValidationAndRevocation() throws Exception {
    call("GET", "/api/users/me", null, null, 401);
    call("GET", "/api/admin/statistics", student, null, 403);
    call("GET", "/api/users/me", "invalid.jwt.token", null, 401);
    call(
        "POST",
        "/api/auth/register",
        null,
        "{\"email\":\"bad\",\"password\":\"short\",\"name\":\"\",\"role\":\"STUDENT\"}",
        400);
    call(
        "POST",
        "/api/auth/register",
        null,
        "{\"email\":\"company@example.invalid\",\"password\":\""
            + PASSWORD
            + "\",\"name\":\"Duplicate\",\"role\":\"COMPANY\"}",
        409);
    for (String role : new String[] {"ADMIN", "SUPERVISOR"})
      call(
          "POST",
          "/api/auth/register",
          null,
          "{\"email\":\"public@example.invalid\",\"password\":\""
              + PASSWORD
              + "\",\"name\":\"No\",\"role\":\""
              + role
              + "\"}",
          403);
    call(
        "POST",
        "/api/auth/login",
        null,
        "{\"email\":\"unknown@example.invalid\",\"password\":\"wrong\"}",
        401);
    call(
        "POST",
        "/api/auth/login",
        null,
        "{\"email\":\"student@example.invalid\",\"password\":\"wrong\"}",
        401);
    call("GET", "/api/offers?size=101", student, null, 400);
    call("GET", "/api/offers?sort=passwordHash", student, null, 400);
    call("GET", "/api/offers?page=-1", student, null, 400);
    call("GET", "/api/offers?direction=wrong", student, null, 400);
    call("GET", "/api/offers/999999", student, null, 404);
    call("GET", "/api/offers/not-a-number", student, null, 400);
    call("POST", "/api/offers", company, "{invalid", 400);
    call("PUT", "/api/users/me", student, "{\"name\":\"Escalation\",\"role\":\"ADMIN\"}", 400);
    call("DELETE", "/api/users/me", student, null, 405);
    mvc.perform(
            post("/api/offers")
                .header("Authorization", "Bearer " + company)
                .contentType("text/plain")
                .content("invalid"))
        .andExpect(status().isUnsupportedMediaType());
    call("POST", "/api/offers", student, offerBody(), 403);
    call("GET", "/api/applications", supervisor, null, 403);
    call("GET", "/api/internships", company, null, 403);
    call("GET", "/actuator/health/liveness", null, null, 200);
    call("GET", "/actuator/health/readiness", null, null, 200);
    call("GET", "/actuator/info", null, null, 200);
    call("GET", "/actuator/env", student, null, 403);
    upload(student, new byte[] {1, 2, 3}, "application/pdf", 400);
    upload(student, new byte[0], "application/pdf", 400);
    upload(student, new byte[5 * 1024 * 1024 + 1], "application/pdf", 400);
    upload(student, pdf(), "text/plain", 400);
    upload(company, pdf(), "application/pdf", 403);
    try (var doc = new PDDocument();
        var out = new ByteArrayOutputStream()) {
      doc.save(out);
      upload(student, out.toByteArray(), "application/pdf", 400);
    }
    create("password-change", Role.STUDENT);
    String token = login("password-change");
    call(
        "PUT",
        "/api/users/me/password",
        token,
        "{\"currentPassword\":\"wrong\",\"newPassword\":\"Updated-Password-2026\"}",
        403);
    call(
        "PUT",
        "/api/users/me/password",
        token,
        "{\"currentPassword\":\"" + PASSWORD + "\",\"newPassword\":\"Updated-Password-2026\"}",
        204);
    call("GET", "/api/users/me", token, null, 401);
  }

  @Autowired org.springframework.security.oauth2.jwt.JwtEncoder encoder;

  @Test
  void resumeWithPortfolioAndEmailLinksCanBeUploadedAndDownloaded() throws Exception {
    byte[] bytes =
        ResumePdfValidatorTest.pdf(
            doc -> {
              ResumePdfValidatorTest.link(
                  doc, ResumePdfValidatorTest.uri("https://portfolio.example.invalid"));
              ResumePdfValidatorTest.link(
                  doc, ResumePdfValidatorTest.uri("mailto:cv@example.invalid"));
              var destination =
                  new org.apache.pdfbox.pdmodel.interactive.documentnavigation.destination
                      .PDPageFitDestination();
              destination.setPage(doc.getPage(0));
              doc.getDocumentCatalog().setOpenAction(destination);
            });
    String token = login("other-student");
    upload(token, bytes, "application/pdf", 200);
    mvc.perform(
            get("/api/resumes/students/"
                    + userService
                        .profileOf(users.findByEmail("other-student@example.invalid").orElseThrow())
                        .id()
                    + "/download")
                .header("Authorization", "Bearer " + token))
        .andExpect(status().isOk())
        .andExpect(content().bytes(bytes));
  }

  @Test
  void corsAndActivePdfContentAreRestricted() throws Exception {
    mvc.perform(
            options("/api/offers")
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "GET"))
        .andExpect(status().isOk())
        .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    mvc.perform(
            options("/api/offers")
                .header("Origin", "https://untrusted.example.invalid")
                .header("Access-Control-Request-Method", "GET"))
        .andExpect(status().isForbidden());
    try (var doc = new PDDocument();
        var out = new ByteArrayOutputStream()) {
      doc.addPage(new PDPage());
      var action =
          new org.apache.pdfbox.pdmodel.interactive.action.PDActionJavaScript(
              "app.alert('example')");
      doc.getDocumentCatalog().setOpenAction(action);
      doc.save(out);
      upload(student, out.toByteArray(), "application/pdf", 400);
    }
    try (var doc = new PDDocument();
        var out = new ByteArrayOutputStream()) {
      var page = new PDPage();
      doc.addPage(page);
      page.getAnnotations()
          .add(new org.apache.pdfbox.pdmodel.interactive.annotation.PDAnnotationText());
      doc.save(out);
      upload(student, out.toByteArray(), "application/pdf", 400);
    }
    try (var doc = new PDDocument();
        var out = new ByteArrayOutputStream()) {
      doc.addPage(new PDPage());
      doc.protect(
          new org.apache.pdfbox.pdmodel.encryption.StandardProtectionPolicy(
              "owner-example",
              "reader-example",
              new org.apache.pdfbox.pdmodel.encryption.AccessPermission()));
      doc.save(out);
      upload(student, out.toByteArray(), "application/pdf", 400);
    }
  }

  @Test
  void jwtRejectsExpiredWrongIssuerAndInvalidSignature() throws Exception {
    var now = java.time.Instant.now();
    for (String issuer : new String[] {"gestion-stages", "wrong-issuer"}) {
      var claims =
          org.springframework.security.oauth2.jwt.JwtClaimsSet.builder()
              .issuer(issuer)
              .subject(Long.toString(studentId))
              .claim("ver", 0)
              .issuedAt(now.minusSeconds(7200))
              .expiresAt(now.minusSeconds(3600))
              .build();
      String expired =
          encoder
              .encode(
                  org.springframework.security.oauth2.jwt.JwtEncoderParameters.from(
                      org.springframework.security.oauth2.jwt.JwsHeader.with(
                              org.springframework.security.oauth2.jose.jws.MacAlgorithm.HS256)
                          .build(),
                      claims))
              .getTokenValue();
      call("GET", "/api/users/me", expired, null, 401);
    }
    String[] parts = student.split("\\.");
    parts[2] = (parts[2].startsWith("A") ? "B" : "A") + parts[2].substring(1);
    call("GET", "/api/users/me", String.join(".", parts), null, 401);
    var claims =
        org.springframework.security.oauth2.jwt.JwtClaimsSet.builder()
            .issuer("wrong-issuer")
            .subject(Long.toString(studentId))
            .claim("ver", 0)
            .issuedAt(now)
            .expiresAt(now.plusSeconds(3600))
            .build();
    String wrongIssuer =
        encoder
            .encode(
                org.springframework.security.oauth2.jwt.JwtEncoderParameters.from(
                    org.springframework.security.oauth2.jwt.JwsHeader.with(
                            org.springframework.security.oauth2.jose.jws.MacAlgorithm.HS256)
                        .build(),
                    claims))
            .getTokenValue();
    call("GET", "/api/users/me", wrongIssuer, null, 401);
  }
}

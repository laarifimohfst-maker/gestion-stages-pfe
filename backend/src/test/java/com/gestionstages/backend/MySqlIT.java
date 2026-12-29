package com.gestionstages.backend;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.junit.jupiter.*;
import org.testcontainers.mysql.MySQLContainer;

@Testcontainers
class MySqlIT extends BackendApplicationTests {
  @Container static final MySQLContainer MYSQL = new MySQLContainer("mysql:8.4");

  @DynamicPropertySource
  static void mysql(DynamicPropertyRegistry p) {
    // PER_CLASS test instances initialize Spring before the JUnit beforeAll container callback.
    MYSQL.start();
    p.add("spring.datasource.url", MYSQL::getJdbcUrl);
    p.add("spring.datasource.username", MYSQL::getUsername);
    p.add("spring.datasource.password", MYSQL::getPassword);
  }

  @org.junit.jupiter.api.Test
  void concurrentApplicationsAndAcceptancesRemainConsistent() throws Exception {
    long concurrentStudent =
        create("concurrent-student", com.gestionstages.backend.enums.Role.STUDENT);
    String token = login("concurrent-student");
    upload(token, pdf(), "application/pdf", 200);
    long first = newOffer(company), second = newOffer(company);
    decision("/api/admin/offers/" + first + "/status", admin, "PUBLISHED", 200);
    decision("/api/admin/offers/" + second + "/status", admin, "PUBLISHED", 200);
    try (var executor = java.util.concurrent.Executors.newFixedThreadPool(2)) {
      var barrier = new java.util.concurrent.CyclicBarrier(2);
      java.util.concurrent.Callable<Integer> apply =
          () -> {
            barrier.await(10, java.util.concurrent.TimeUnit.SECONDS);
            return mvc.perform(
                    org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
                            "/api/applications")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("{\"offerId\":" + first + "}"))
                .andReturn()
                .getResponse()
                .getStatus();
          };
      var results =
          executor.invokeAll(
              java.util.List.of(apply, apply), 30, java.util.concurrent.TimeUnit.SECONDS);
      var codes = new java.util.ArrayList<Integer>();
      for (var f : results) codes.add(f.get());
      java.util.Collections.sort(codes);
      org.junit.jupiter.api.Assertions.assertEquals(java.util.List.of(201, 409), codes);
      long firstApp =
          applications.findAll().stream()
              .filter(a -> a.getStudent().getId().equals(concurrentStudent))
              .findFirst()
              .orElseThrow()
              .getId();
      long secondApp =
          id(call("POST", "/api/applications", token, "{\"offerId\":" + second + "}", 201));
      var acceptBarrier = new java.util.concurrent.CyclicBarrier(2);
      java.util.List<java.util.concurrent.Callable<Integer>> tasks = new java.util.ArrayList<>();
      for (long appId : new long[] {firstApp, secondApp})
        tasks.add(
            () -> {
              acceptBarrier.await(10, java.util.concurrent.TimeUnit.SECONDS);
              return mvc.perform(
                      org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch(
                              "/api/applications/" + appId + "/status")
                          .header("Authorization", "Bearer " + company)
                          .contentType("application/json")
                          .content("{\"status\":\"ACCEPTED\"}"))
                  .andReturn()
                  .getResponse()
                  .getStatus();
            });
      codes.clear();
      for (var f : executor.invokeAll(tasks, 30, java.util.concurrent.TimeUnit.SECONDS))
        codes.add(f.get());
      java.util.Collections.sort(codes);
      org.junit.jupiter.api.Assertions.assertEquals(java.util.List.of(200, 409), codes);
      org.junit.jupiter.api.Assertions.assertEquals(
          1,
          internships.findAll().stream()
              .filter(i -> java.util.Objects.equals(i.getActiveStudentId(), concurrentStudent))
              .count());
    }
  }
}

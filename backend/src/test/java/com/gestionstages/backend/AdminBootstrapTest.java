package com.gestionstages.backend;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.gestionstages.backend.config.AdminBootstrap;
import com.gestionstages.backend.dto.Requests.Register;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.repository.UserRepository;
import com.gestionstages.backend.service.UserService;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;

class AdminBootstrapTest {
  @Test
  void firstAdminRequiresExplicitValidCredentials() {
    var users = mock(UserRepository.class);
    var service = mock(UserService.class);
    try (var factory = Validation.buildDefaultValidatorFactory()) {
      var bootstrap =
          new AdminBootstrap(
              users,
              service,
              factory.getValidator(),
              "first@example.invalid",
              "Initial-Password-2026");
      bootstrap.run(null);
      verify(service)
          .create(
              new Register(
                  "first@example.invalid", "Initial-Password-2026", "Administrateur", Role.ADMIN),
              AccountStatus.ACTIVE);
    }
  }

  @Test
  void missingAndPartialConfigurationNeverCreateDefaultCredentials() {
    var users = mock(UserRepository.class);
    var service = mock(UserService.class);
    try (var factory = Validation.buildDefaultValidatorFactory()) {
      new AdminBootstrap(users, service, factory.getValidator(), "", "").run(null);
      assertThrows(
          IllegalArgumentException.class,
          () ->
              new AdminBootstrap(
                      users, service, factory.getValidator(), "admin@example.invalid", "")
                  .run(null));
      verifyNoInteractions(service);
    }
  }

  @Test
  void existingAdministratorIsNeverReset() {
    var users = mock(UserRepository.class);
    var service = mock(UserService.class);
    when(users.existsByRole(Role.ADMIN)).thenReturn(true);
    try (var factory = Validation.buildDefaultValidatorFactory()) {
      new AdminBootstrap(
              users,
              service,
              factory.getValidator(),
              "ignored@example.invalid",
              "Different-Password-2026")
          .run(null);
      verifyNoInteractions(service);
    }
  }
}

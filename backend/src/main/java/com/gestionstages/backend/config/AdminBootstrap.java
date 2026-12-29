package com.gestionstages.backend.config;

import com.gestionstages.backend.dto.Requests.Register;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.repository.UserRepository;
import com.gestionstages.backend.service.UserService;
import jakarta.validation.Validator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class AdminBootstrap implements ApplicationRunner {
  private final UserRepository users;
  private final UserService service;
  private final Validator validator;
  private final String email;
  private final String password;

  public AdminBootstrap(
      UserRepository users,
      UserService service,
      Validator validator,
      @Value("${app.admin.email:}") String email,
      @Value("${app.admin.password:}") String password) {
    this.users = users;
    this.service = service;
    this.validator = validator;
    this.email = email;
    this.password = password;
  }

  @Override
  @Transactional
  public void run(ApplicationArguments args) {
    if (users.existsByRole(Role.ADMIN)) return;
    if (email.isBlank() && password.isBlank()) return;
    Register r = new Register(email, password, "Administrateur", Role.ADMIN);
    if (!validator.validate(r).isEmpty())
      throw new IllegalArgumentException("Configuration initiale administrateur invalide");
    service.create(r, AccountStatus.ACTIVE);
  }
}

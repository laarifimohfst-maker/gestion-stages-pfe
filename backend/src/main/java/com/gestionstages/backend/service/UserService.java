package com.gestionstages.backend.service;

import com.gestionstages.backend.dto.Requests.*;
import com.gestionstages.backend.dto.Responses.*;
import com.gestionstages.backend.entity.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.exception.ApiException;
import com.gestionstages.backend.mapper.ApiMapper;
import com.gestionstages.backend.repository.*;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class UserService {
  private final UserRepository users;
  private final StudentProfileRepository students;
  private final CompanyProfileRepository companies;
  private final SupervisorProfileRepository supervisors;
  private final AccessService access;
  private final PasswordEncoder passwords;

  public UserView register(Register r) {
    if (r.role() != Role.STUDENT && r.role() != Role.COMPANY) throw ApiException.forbidden();
    return ApiMapper.user(create(r, AccountStatus.PENDING));
  }

  public User create(Register r, AccountStatus status) {
    String email = r.email().strip().toLowerCase(Locale.ROOT);
    if (users.findByEmail(email).isPresent()) throw ApiException.conflict("Email deja utilise");
    checkPassword(r.password());
    User u = new User();
    u.setEmail(email);
    u.setName(r.name());
    u.setPasswordHash(passwords.encode(r.password()));
    u.setRole(r.role());
    u.setStatus(status);
    users.saveAndFlush(u);
    switch (u.getRole()) {
      case STUDENT -> {
        StudentProfile p = new StudentProfile();
        p.setUser(u);
        students.save(p);
      }
      case COMPANY -> {
        CompanyProfile p = new CompanyProfile();
        p.setUser(u);
        companies.save(p);
      }
      case SUPERVISOR -> {
        SupervisorProfile p = new SupervisorProfile();
        p.setUser(u);
        supervisors.save(p);
      }
      default -> {}
    }
    return u;
  }

  public static void checkPassword(String p) {
    if (p.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
      throw new IllegalArgumentException("Mot de passe trop long");
  }

  @Transactional(readOnly = true)
  public UserView profile() {
    return profileOf(access.current());
  }

  public UserView profileOf(User u) {
    Map<String, String> p = new LinkedHashMap<>();
    switch (u.getRole()) {
      case STUDENT ->
          students
              .findByUserId(u.getId())
              .ifPresent(
                  s -> {
                    put(p, "school", s.getSchool());
                    put(p, "specialization", s.getSpecialization());
                  });
      case COMPANY ->
          companies
              .findByUserId(u.getId())
              .ifPresent(
                  c -> {
                    put(p, "sector", c.getSector());
                    put(p, "website", c.getWebsite());
                    put(p, "address", c.getAddress());
                  });
      case SUPERVISOR ->
          supervisors
              .findByUserId(u.getId())
              .ifPresent(s -> put(p, "department", s.getDepartment()));
      default -> {}
    }
    return new UserView(u.getId(), u.getEmail(), u.getName(), u.getRole(), u.getStatus(), p);
  }

  private static void put(Map<String, String> p, String k, String v) {
    if (v != null) p.put(k, v);
  }

  public UserView update(Profile r) {
    User u = access.current();
    u.setName(r.name());
    switch (u.getRole()) {
      case STUDENT -> {
        StudentProfile p = students.findByUserId(u.getId()).orElseThrow(ApiException::missing);
        p.setSchool(r.school());
        p.setSpecialization(r.specialization());
      }
      case COMPANY -> {
        CompanyProfile p = companies.findByUserId(u.getId()).orElseThrow(ApiException::missing);
        p.setSector(r.sector());
        p.setWebsite(r.website());
        p.setAddress(r.address());
      }
      case SUPERVISOR ->
          supervisors
              .findByUserId(u.getId())
              .orElseThrow(ApiException::missing)
              .setDepartment(r.department());
      default -> {}
    }
    return profileOf(u);
  }

  public void password(Password r) {
    User current = access.current();
    User u = users.lockById(current.getId()).orElseThrow(ApiException::missing);
    if (!passwords.matches(r.currentPassword(), u.getPasswordHash()))
      throw ApiException.forbidden();
    checkPassword(r.newPassword());
    u.setPasswordHash(passwords.encode(r.newPassword()));
    u.setTokenVersion(u.getTokenVersion() + 1);
  }

  public UserView supervisor(Register r) {
    access.role(access.current(), Role.ADMIN);
    if (r.role() != Role.SUPERVISOR) throw ApiException.forbidden();
    return ApiMapper.user(create(r, AccountStatus.ACTIVE));
  }

  public UserView decision(Long id, AccountStatus status) {
    User actor = access.current();
    access.role(actor, Role.ADMIN);
    User u = users.lockById(id).orElseThrow(ApiException::missing);
    if (u.getRole() == Role.ADMIN) throw ApiException.conflict("Compte administrateur protege");
    boolean valid =
        switch (u.getStatus()) {
          case PENDING -> status == AccountStatus.ACTIVE || status == AccountStatus.REJECTED;
          case ACTIVE -> status == AccountStatus.DISABLED;
          case DISABLED -> status == AccountStatus.ACTIVE;
          case REJECTED -> false;
        };
    if (!valid) throw ApiException.conflict("Transition de compte invalide");
    u.setStatus(status);
    u.setTokenVersion(u.getTokenVersion() + 1);
    return ApiMapper.user(u);
  }

  @Transactional(readOnly = true)
  public PageView<UserView> list(String q, Role role, AccountStatus status, Pageable page) {
    access.role(access.current(), Role.ADMIN);
    return PageView.of(
        users
            .findAll(
                (root, query, cb) -> {
                  var predicates = new ArrayList<jakarta.persistence.criteria.Predicate>();
                  if (q != null && !q.isBlank())
                    predicates.add(
                        cb.or(
                            cb.like(cb.lower(root.get("name")), SearchService.like(q), '\\'),
                            cb.like(cb.lower(root.get("email")), SearchService.like(q), '\\')));
                  if (role != null) predicates.add(cb.equal(root.get("role"), role));
                  if (status != null) predicates.add(cb.equal(root.get("status"), status));
                  return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
                },
                page)
            .map(ApiMapper::user));
  }
}

package com.gestionstages.backend;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.gestionstages.backend.dto.Requests.*;
import com.gestionstages.backend.entity.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.exception.ApiException;
import com.gestionstages.backend.repository.*;
import com.gestionstages.backend.service.*;
import java.time.LocalDate;
import java.util.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class BusinessRulesTest {
  @Test
  void tokenLifetimeMustBePositive() {
    var encoder = mock(org.springframework.security.oauth2.jwt.JwtEncoder.class);
    assertThrows(
        IllegalArgumentException.class,
        () -> new com.gestionstages.backend.security.JwtService(encoder, 0));
    assertEquals(
        3600, new com.gestionstages.backend.security.JwtService(encoder, 3600).expiration());
  }

  @Mock ApplicationRepository applications;
  @Mock InternshipOfferRepository offers;
  @Mock UserRepository users;
  @Mock InternshipRepository internships;
  @Mock ResumeRepository resumes;
  @Mock AccessService access;
  @InjectMocks ApplicationService service;

  @Test
  void acceptanceRejectsAnExistingActiveInternship() {
    User student = user(1, Role.STUDENT);
    User company = user(2, Role.COMPANY);
    InternshipOffer offer = new InternshipOffer();
    offer.setId(3L);
    offer.setCompany(company);
    offer.setStatus(OfferStatus.PUBLISHED);
    offer.setDeadline(LocalDate.now().plusDays(1));
    Application a = new Application();
    a.setId(4L);
    a.setStudent(student);
    a.setOffer(offer);
    when(access.current()).thenReturn(company);
    when(applications.findById(4L)).thenReturn(Optional.of(a));
    when(users.lockById(1L)).thenReturn(Optional.of(student));
    when(offers.lockById(3L)).thenReturn(Optional.of(offer));
    when(applications.lockById(4L)).thenReturn(Optional.of(a));
    when(internships.existsByActiveStudentId(1L)).thenReturn(true);
    assertThrows(ApiException.class, () -> service.decision(4L, ApplicationStatus.ACCEPTED));
    verify(internships, never()).save(any());
    assertEquals(ApplicationStatus.PENDING, a.getStatus());
  }

  @Test
  void expiredOfferCannotReceiveApplications() {
    User student = user(1, Role.STUDENT);
    InternshipOffer offer = new InternshipOffer();
    offer.setStatus(OfferStatus.PUBLISHED);
    offer.setDeadline(LocalDate.now().minusDays(1));
    when(access.current()).thenReturn(student);
    when(users.lockById(1L)).thenReturn(Optional.of(student));
    when(offers.lockById(3L)).thenReturn(Optional.of(offer));
    assertThrows(ApiException.class, () -> service.apply(new Apply(3L, null)));
    verify(applications, never()).save(any());
  }

  @Test
  void passwordsRespectBcryptByteLimit() {
    assertThrows(IllegalArgumentException.class, () -> UserService.checkPassword("é".repeat(40)));
    assertDoesNotThrow(() -> UserService.checkPassword("A".repeat(72)));
  }

  @Test
  void paginationAndSearchEscapeWildcards() {
    assertEquals("%a\\%b\\_c%", SearchService.like("A%B_C"));
    assertThrows(IllegalArgumentException.class, () -> SearchService.page(0, 0, "id", "ASC"));
    assertEquals(20, SearchService.page(0, 20, "createdAt", "ASC").getPageSize());
  }

  static User user(long id, Role role) {
    User u = new User();
    u.setId(id);
    u.setRole(role);
    u.setStatus(AccountStatus.ACTIVE);
    return u;
  }
}

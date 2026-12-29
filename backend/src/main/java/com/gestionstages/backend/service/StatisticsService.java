package com.gestionstages.backend.service;

import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.repository.*;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class StatisticsService {
  private final UserRepository users;
  private final InternshipOfferRepository offers;
  private final ApplicationRepository applications;
  private final InternshipRepository internships;
  private final AccessService access;

  @Transactional(readOnly = true)
  public Map<String, Long> get() {
    access.role(access.current(), Role.ADMIN);
    return Map.of(
        "students",
        users.countByRole(Role.STUDENT),
        "companies",
        users.countByRole(Role.COMPANY),
        "supervisors",
        users.countByRole(Role.SUPERVISOR),
        "publishedOffers",
        offers.countByStatus(OfferStatus.PUBLISHED),
        "applications",
        applications.count(),
        "acceptedApplications",
        applications.countByStatus(ApplicationStatus.ACCEPTED),
        "rejectedApplications",
        applications.countByStatus(ApplicationStatus.REJECTED),
        "ongoingInternships",
        internships.countByStatus(InternshipStatus.IN_PROGRESS),
        "completedInternships",
        internships.countByStatus(InternshipStatus.COMPLETED));
  }
}

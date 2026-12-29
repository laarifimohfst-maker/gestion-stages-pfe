package com.gestionstages.backend.dto;

import com.gestionstages.backend.enums.*;
import java.time.*;
import java.util.*;

public final class Responses {
  private Responses() {}

  public record UserView(
      Long id,
      String email,
      String name,
      Role role,
      AccountStatus status,
      Map<String, String> profile) {}

  public record Token(String accessToken, String tokenType, long expiresIn, UserView user) {}

  public record OfferView(
      Long id,
      Long companyId,
      String companyName,
      String title,
      String description,
      String location,
      String specialization,
      LocalDate deadline,
      OfferStatus status) {}

  public record ApplicationView(
      Long id,
      Long studentId,
      Long offerId,
      String motivation,
      ApplicationStatus status,
      Instant createdAt) {}

  public record InternshipView(
      Long id, Long studentId, Long applicationId, Long supervisorId, InternshipStatus status) {}

  public record FollowUpView(
      Long id, Long internshipId, Long authorId, String observation, Instant createdAt) {}

  public record ResumeView(
      Long id, Long studentId, String originalName, long size, Instant updatedAt) {}

  public record PageView<T>(
      List<T> content, int page, int size, long totalElements, int totalPages) {
    public static <T> PageView<T> of(org.springframework.data.domain.Page<T> page) {
      return new PageView<>(
          page.getContent(),
          page.getNumber(),
          page.getSize(),
          page.getTotalElements(),
          page.getTotalPages());
    }
  }
}

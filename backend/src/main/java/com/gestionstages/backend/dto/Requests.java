package com.gestionstages.backend.dto;

import com.gestionstages.backend.enums.*;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

public final class Requests {
  private Requests() {}

  public record Register(
      @NotBlank @Email @Size(max = 254) String email,
      @NotBlank @Size(min = 12, max = 72) String password,
      @NotBlank @Size(max = 120) String name,
      @NotNull Role role) {}

  public record Login(@NotBlank @Email String email, @NotBlank String password) {}

  public record Profile(
      @NotBlank @Size(max = 120) String name,
      @Size(max = 255) String school,
      @Size(max = 255) String specialization,
      @Size(max = 255) String sector,
      @Size(max = 255) @Pattern(regexp = "^(https?://[^\\s]+)?$") String website,
      @Size(max = 255) String address,
      @Size(max = 255) String department) {}

  public record Password(
      @NotBlank String currentPassword, @NotBlank @Size(min = 12, max = 72) String newPassword) {}

  public record Offer(
      @NotBlank @Size(max = 160) String title,
      @NotBlank @Size(max = 10000) String description,
      @NotBlank @Size(max = 120) String location,
      @NotBlank @Size(max = 120) String specialization,
      @NotNull @FutureOrPresent LocalDate deadline) {}

  public record Apply(@NotNull @Positive Long offerId, @Size(max = 4000) String motivation) {}

  public record AccountDecision(@NotNull AccountStatus status) {}

  public record OfferDecision(@NotNull OfferStatus status) {}

  public record ApplicationDecision(@NotNull ApplicationStatus status) {}

  public record InternshipDecision(@NotNull InternshipStatus status) {}

  public record Assignment(@NotNull @Positive Long supervisorId) {}

  public record Observation(@NotBlank @Size(max = 4000) String observation) {}
}

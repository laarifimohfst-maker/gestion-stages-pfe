package com.gestionstages.backend.mapper;

import com.gestionstages.backend.dto.Responses.*;
import com.gestionstages.backend.entity.*;
import java.util.Map;

public final class ApiMapper {
  private ApiMapper() {}

  public static UserView user(User u) {
    return new UserView(u.getId(), u.getEmail(), u.getName(), u.getRole(), u.getStatus(), Map.of());
  }

  public static OfferView offer(InternshipOffer o) {
    return new OfferView(
        o.getId(),
        o.getCompany().getId(),
        o.getCompany().getName(),
        o.getTitle(),
        o.getDescription(),
        o.getLocation(),
        o.getSpecialization(),
        o.getDeadline(),
        o.getStatus());
  }

  public static ApplicationView application(Application a) {
    return new ApplicationView(
        a.getId(),
        a.getStudent().getId(),
        a.getOffer().getId(),
        a.getMotivation(),
        a.getStatus(),
        a.getCreatedAt());
  }

  public static InternshipView internship(Internship i) {
    return new InternshipView(
        i.getId(),
        i.getStudent().getId(),
        i.getApplication().getId(),
        i.getSupervisor() == null ? null : i.getSupervisor().getId(),
        i.getStatus());
  }

  public static FollowUpView followUp(InternshipFollowUp f) {
    return new FollowUpView(
        f.getId(),
        f.getInternship().getId(),
        f.getAuthor().getId(),
        f.getObservation(),
        f.getCreatedAt());
  }

  public static ResumeView resume(Resume r) {
    return new ResumeView(
        r.getId(), r.getStudent().getId(), r.getOriginalName(), r.getSize(), r.getUpdatedAt());
  }
}

package com.gestionstages.backend.service;

import com.gestionstages.backend.dto.Requests.*;
import com.gestionstages.backend.dto.Responses.*;
import com.gestionstages.backend.entity.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.exception.ApiException;
import com.gestionstages.backend.mapper.ApiMapper;
import com.gestionstages.backend.repository.*;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class ApplicationService {
  private final ApplicationRepository applications;
  private final InternshipOfferRepository offers;
  private final UserRepository users;
  private final InternshipRepository internships;
  private final ResumeRepository resumes;
  private final AccessService access;

  public ApplicationView apply(Apply r) {
    User actor = access.current();
    access.role(actor, Role.STUDENT);
    User student = users.lockById(actor.getId()).orElseThrow(ApiException::missing);
    InternshipOffer offer = offers.lockById(r.offerId()).orElseThrow(ApiException::missing);
    if (offer.getStatus() != OfferStatus.PUBLISHED
        || offer.getDeadline().isBefore(LocalDate.now())
        || offer.getCompany().getStatus() != AccountStatus.ACTIVE)
      throw ApiException.conflict("Offre indisponible");
    if (internships.existsByActiveStudentId(student.getId()))
      throw ApiException.conflict("Stage actif existant");
    if (applications.existsByStudentIdAndOfferId(student.getId(), offer.getId()))
      throw ApiException.conflict("Candidature deja deposee");
    if (resumes.findByStudentId(student.getId()).isEmpty())
      throw ApiException.conflict("CV requis");
    Application a = new Application();
    a.setStudent(student);
    a.setOffer(offer);
    a.setMotivation(r.motivation());
    return ApiMapper.application(applications.save(a));
  }

  public ApplicationView decision(Long id, ApplicationStatus status) {
    User actor = access.current();
    Application snapshot = applications.findById(id).orElseThrow(ApiException::missing);
    User student = users.lockById(snapshot.getStudent().getId()).orElseThrow(ApiException::missing);
    InternshipOffer offer =
        offers.lockById(snapshot.getOffer().getId()).orElseThrow(ApiException::missing);
    Application a = applications.lockById(id).orElseThrow(ApiException::missing);
    if (status == ApplicationStatus.WITHDRAWN) {
      access.role(actor, Role.STUDENT);
      access.owner(actor, student.getId());
    } else {
      access.role(actor, Role.COMPANY);
      access.owner(actor, offer.getCompany().getId());
      if (status != ApplicationStatus.ACCEPTED && status != ApplicationStatus.REJECTED)
        throw ApiException.conflict("Decision invalide");
    }
    if (a.getStatus() != ApplicationStatus.PENDING)
      throw ApiException.conflict("Candidature deja traitee");
    if (status == ApplicationStatus.ACCEPTED) {
      if (offer.getStatus() != OfferStatus.PUBLISHED
          || offer.getDeadline().isBefore(LocalDate.now())
          || student.getStatus() != AccountStatus.ACTIVE)
        throw ApiException.conflict("Acceptation impossible");
      if (internships.existsByActiveStudentId(student.getId()))
        throw ApiException.conflict("Stage actif existant");
      Internship i = new Internship();
      i.setStudent(student);
      i.setApplication(a);
      i.setActiveStudentId(student.getId());
      internships.save(i);
    }
    a.setStatus(status);
    return ApiMapper.application(a);
  }

  @Transactional(readOnly = true)
  public ApplicationView get(Long id) {
    User u = access.current();
    Application a = applications.findById(id).orElseThrow(ApiException::missing);
    authorize(u, a);
    return ApiMapper.application(a);
  }

  private void authorize(User u, Application a) {
    if (u.getRole() == Role.ADMIN) return;
    if (u.getRole() == Role.STUDENT && u.getId().equals(a.getStudent().getId())) return;
    if (u.getRole() == Role.COMPANY && u.getId().equals(a.getOffer().getCompany().getId())) return;
    throw ApiException.forbidden();
  }

  @Transactional(readOnly = true)
  public PageView<ApplicationView> list(ApplicationStatus status, Long offerId, Pageable page) {
    User u = access.current();
    access.role(u, Role.STUDENT, Role.COMPANY, Role.ADMIN);
    return PageView.of(
        applications
            .findAll(
                (root, query, cb) -> {
                  var p = cb.conjunction();
                  if (u.getRole() == Role.STUDENT)
                    p = cb.and(p, cb.equal(root.get("student").get("id"), u.getId()));
                  if (u.getRole() == Role.COMPANY)
                    p = cb.and(p, cb.equal(root.get("offer").get("company").get("id"), u.getId()));
                  if (status != null) p = cb.and(p, cb.equal(root.get("status"), status));
                  if (offerId != null)
                    p = cb.and(p, cb.equal(root.get("offer").get("id"), offerId));
                  return p;
                },
                page)
            .map(ApiMapper::application));
  }
}

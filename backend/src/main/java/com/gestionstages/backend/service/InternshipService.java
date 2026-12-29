package com.gestionstages.backend.service;

import com.gestionstages.backend.dto.Responses.*;
import com.gestionstages.backend.entity.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.exception.ApiException;
import com.gestionstages.backend.mapper.ApiMapper;
import com.gestionstages.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class InternshipService {
  private final InternshipRepository internships;
  private final InternshipFollowUpRepository followUps;
  private final UserRepository users;
  private final UserService userService;
  private final AccessService access;

  public void authorize(User u, Internship i) {
    if (u.getRole() == Role.ADMIN) return;
    if (u.getRole() == Role.STUDENT && u.getId().equals(i.getStudent().getId())) return;
    if (u.getRole() == Role.SUPERVISOR
        && i.getSupervisor() != null
        && u.getId().equals(i.getSupervisor().getId())) return;
    throw ApiException.forbidden();
  }

  @Transactional(readOnly = true)
  public InternshipView get(Long id) {
    Internship i = internships.findById(id).orElseThrow(ApiException::missing);
    authorize(access.current(), i);
    return ApiMapper.internship(i);
  }

  @Transactional(readOnly = true)
  public PageView<InternshipView> list(InternshipStatus status, Pageable page) {
    User u = access.current();
    access.role(u, Role.STUDENT, Role.SUPERVISOR, Role.ADMIN);
    return PageView.of(
        internships
            .findAll(
                (root, query, cb) -> {
                  var p = cb.conjunction();
                  if (u.getRole() == Role.STUDENT)
                    p = cb.and(p, cb.equal(root.get("student").get("id"), u.getId()));
                  if (u.getRole() == Role.SUPERVISOR)
                    p = cb.and(p, cb.equal(root.get("supervisor").get("id"), u.getId()));
                  if (status != null) p = cb.and(p, cb.equal(root.get("status"), status));
                  return p;
                },
                page)
            .map(ApiMapper::internship));
  }

  public InternshipView assign(Long id, Long supervisorId) {
    access.role(access.current(), Role.ADMIN);
    User supervisor = users.lockById(supervisorId).orElseThrow(ApiException::missing);
    if (supervisor.getRole() != Role.SUPERVISOR || supervisor.getStatus() != AccountStatus.ACTIVE)
      throw ApiException.conflict("Encadrant indisponible");
    Internship i = internships.lockById(id).orElseThrow(ApiException::missing);
    if (i.getStatus() == InternshipStatus.COMPLETED) throw ApiException.conflict("Stage termine");
    i.setSupervisor(supervisor);
    return ApiMapper.internship(i);
  }

  public InternshipView status(Long id, InternshipStatus status) {
    User u = access.current();
    access.role(u, Role.SUPERVISOR, Role.ADMIN);
    Internship i = internships.lockById(id).orElseThrow(ApiException::missing);
    authorize(u, i);
    boolean valid =
        i.getStatus() == InternshipStatus.NOT_STARTED && status == InternshipStatus.IN_PROGRESS
            || i.getStatus() == InternshipStatus.IN_PROGRESS
                && status == InternshipStatus.COMPLETED;
    if (!valid) throw ApiException.conflict("Transition de stage invalide");
    if (i.getSupervisor() == null) throw ApiException.conflict("Encadrant requis");
    i.setStatus(status);
    if (status == InternshipStatus.COMPLETED) i.setActiveStudentId(null);
    return ApiMapper.internship(i);
  }

  public FollowUpView observe(Long id, String text) {
    User u = access.current();
    access.role(u, Role.SUPERVISOR);
    Internship i = internships.lockById(id).orElseThrow(ApiException::missing);
    authorize(u, i);
    if (i.getStatus() == InternshipStatus.COMPLETED) throw ApiException.conflict("Stage termine");
    InternshipFollowUp f = new InternshipFollowUp();
    f.setInternship(i);
    f.setAuthor(u);
    f.setObservation(text);
    return ApiMapper.followUp(followUps.save(f));
  }

  @Transactional(readOnly = true)
  public PageView<FollowUpView> observations(Long id, Pageable page) {
    Internship i = internships.findById(id).orElseThrow(ApiException::missing);
    authorize(access.current(), i);
    return PageView.of(followUps.findByInternshipId(id, page).map(ApiMapper::followUp));
  }

  @Transactional(readOnly = true)
  public PageView<UserView> students(Pageable page) {
    User u = access.current();
    access.role(u, Role.SUPERVISOR);
    return PageView.of(
        users
            .findAll(
                (root, query, cb) -> {
                  var sub = query.subquery(Long.class);
                  var i = sub.from(Internship.class);
                  sub.select(i.get("student").get("id"))
                      .where(cb.equal(i.get("supervisor").get("id"), u.getId()));
                  return root.get("id").in(sub);
                },
                page)
            .map(userService::profileOf));
  }
}

package com.gestionstages.backend.service;

import com.gestionstages.backend.dto.Requests.*;
import com.gestionstages.backend.dto.Responses.*;
import com.gestionstages.backend.entity.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.exception.ApiException;
import com.gestionstages.backend.mapper.ApiMapper;
import com.gestionstages.backend.repository.*;
import java.time.LocalDate;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class OfferService {
  private final InternshipOfferRepository offers;
  private final ApplicationRepository applications;
  private final AccessService access;

  public OfferView create(Offer r) {
    User u = access.current();
    access.role(u, Role.COMPANY);
    InternshipOffer o = new InternshipOffer();
    o.setCompany(u);
    fill(o, r);
    return ApiMapper.offer(offers.save(o));
  }

  private void fill(InternshipOffer o, Offer r) {
    if (r.deadline().isBefore(LocalDate.now())) throw ApiException.conflict("Offre expiree");
    o.setTitle(r.title());
    o.setDescription(r.description());
    o.setLocation(r.location());
    o.setSpecialization(r.specialization());
    o.setDeadline(r.deadline());
    o.setStatus(OfferStatus.PENDING);
  }

  public OfferView update(Long id, Offer r) {
    User u = access.current();
    access.role(u, Role.COMPANY);
    InternshipOffer o = offers.lockById(id).orElseThrow(ApiException::missing);
    access.owner(u, o.getCompany().getId());
    if (o.getStatus() == OfferStatus.CLOSED) throw ApiException.conflict("Offre fermee");
    fill(o, r);
    return ApiMapper.offer(o);
  }

  public OfferView submit(Long id) {
    User u = access.current();
    access.role(u, Role.COMPANY);
    InternshipOffer o = offers.lockById(id).orElseThrow(ApiException::missing);
    access.owner(u, o.getCompany().getId());
    if (o.getStatus() != OfferStatus.REJECTED)
      throw ApiException.conflict("Seule une offre refusee peut etre resoumise");
    if (o.getDeadline().isBefore(LocalDate.now())) throw ApiException.conflict("Offre expiree");
    o.setStatus(OfferStatus.PENDING);
    return ApiMapper.offer(o);
  }

  public OfferView decision(Long id, OfferStatus status) {
    User u = access.current();
    InternshipOffer o = offers.lockById(id).orElseThrow(ApiException::missing);
    if (status == OfferStatus.CLOSED) {
      access.role(u, Role.COMPANY, Role.ADMIN);
      access.owner(u, o.getCompany().getId());
      if (o.getStatus() != OfferStatus.PUBLISHED) throw ApiException.conflict("Offre non publiee");
    } else {
      access.role(u, Role.ADMIN);
      if (o.getStatus() != OfferStatus.PENDING
          || (status != OfferStatus.PUBLISHED && status != OfferStatus.REJECTED))
        throw ApiException.conflict("Transition d'offre invalide");
      if (status == OfferStatus.PUBLISHED && o.getDeadline().isBefore(LocalDate.now()))
        throw ApiException.conflict("Offre expiree");
    }
    o.setStatus(status);
    return ApiMapper.offer(o);
  }

  public void delete(Long id) {
    User u = access.current();
    access.role(u, Role.COMPANY);
    InternshipOffer o = offers.lockById(id).orElseThrow(ApiException::missing);
    access.owner(u, o.getCompany().getId());
    if (o.getStatus() == OfferStatus.PUBLISHED || applications.existsByOfferId(id))
      throw ApiException.conflict("Offre publiee ou contenant des candidatures");
    offers.delete(o);
  }

  @Transactional(readOnly = true)
  public OfferView get(Long id) {
    User u = access.current();
    InternshipOffer o = offers.findById(id).orElseThrow(ApiException::missing);
    if (o.getStatus() != OfferStatus.PUBLISHED) access.owner(u, o.getCompany().getId());
    return ApiMapper.offer(o);
  }

  @Transactional(readOnly = true)
  public PageView<OfferView> list(
      String q,
      String location,
      String specialization,
      OfferStatus status,
      boolean mine,
      Pageable page) {
    User u = access.current();
    if (mine) access.role(u, Role.COMPANY);
    return PageView.of(
        offers
            .findAll(
                (root, query, cb) -> {
                  var p = new ArrayList<jakarta.persistence.criteria.Predicate>();
                  if (mine) p.add(cb.equal(root.get("company").get("id"), u.getId()));
                  else if (u.getRole() != Role.ADMIN) {
                    p.add(cb.equal(root.get("status"), OfferStatus.PUBLISHED));
                    p.add(cb.greaterThanOrEqualTo(root.get("deadline"), LocalDate.now()));
                  }
                  if (status != null) p.add(cb.equal(root.get("status"), status));
                  if (q != null)
                    p.add(cb.like(cb.lower(root.get("title")), SearchService.like(q), '\\'));
                  if (location != null)
                    p.add(
                        cb.like(
                            cb.lower(root.get("location")), SearchService.like(location), '\\'));
                  if (specialization != null)
                    p.add(
                        cb.like(
                            cb.lower(root.get("specialization")),
                            SearchService.like(specialization),
                            '\\'));
                  return cb.and(p.toArray(jakarta.persistence.criteria.Predicate[]::new));
                },
                page)
            .map(ApiMapper::offer));
  }
}

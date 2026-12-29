package com.gestionstages.backend.service;

import com.gestionstages.backend.dto.Responses.ResumeView;
import com.gestionstages.backend.entity.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.exception.ApiException;
import com.gestionstages.backend.mapper.ApiMapper;
import com.gestionstages.backend.repository.*;
import com.gestionstages.backend.storage.*;
import java.io.IOException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.*;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Transactional
public class ResumeService {
  private final ResumeRepository resumes;
  private final UserRepository users;
  private final ApplicationRepository applications;
  private final InternshipRepository internships;
  private final StorageService storage;
  private final AccessService access;

  public ResumeView upload(MultipartFile file) {
    User actor = access.current();
    access.role(actor, Role.STUDENT);
    User u = users.lockById(actor.getId()).orElseThrow(ApiException::missing);
    byte[] bytes = validate(file);
    Resume r = resumes.findByStudentId(u.getId()).orElseGet(Resume::new);
    String old = r.getStorageKey();
    String key = UUID.randomUUID() + ".pdf";
    storage.put(key, bytes);
    afterCompletion(key, old);
    r.setStudent(u);
    r.setStorageKey(key);
    r.setSize(bytes.length);
    r.setOriginalName("cv.pdf");
    return ApiMapper.resume(resumes.saveAndFlush(r));
  }

  private byte[] validate(MultipartFile file) {
    if (file.isEmpty() || file.getSize() > 5L * 1024 * 1024)
      throw new ApiException(HttpStatus.BAD_REQUEST, "PDF vide ou superieur a 5 Mo");
    if (!"application/pdf".equalsIgnoreCase(file.getContentType()))
      throw new ApiException(HttpStatus.BAD_REQUEST, "Type PDF requis");
    try {
      byte[] bytes = file.getBytes();
      ResumePdfValidator.validate(bytes);
      return bytes;
    } catch (IOException e) {
      throw new ApiException(
          HttpStatus.BAD_REQUEST,
          "Impossible de lire le fichier PDF. Réessayez avec une nouvelle copie.");
    }
  }

  private void afterCompletion(String fresh, String old) {
    TransactionSynchronizationManager.registerSynchronization(
        new TransactionSynchronization() {
          @Override
          public void afterCompletion(int status) {
            String obsolete = status == STATUS_COMMITTED ? old : fresh;
            if (obsolete != null)
              try {
                storage.delete(obsolete);
              } catch (RuntimeException ex) {
                org.slf4j.LoggerFactory.getLogger(ResumeService.class)
                    .warn("Nettoyage stockage a reessayer");
              }
          }
        });
  }

  public void delete() {
    User actor = access.current();
    access.role(actor, Role.STUDENT);
    users.lockById(actor.getId()).orElseThrow(ApiException::missing);
    Resume r = resumes.findByStudentId(actor.getId()).orElseThrow(ApiException::missing);
    String key = r.getStorageKey();
    resumes.delete(r);
    afterCompletion(null, key);
  }

  private Resume authorized(Long studentId) {
    User u = access.current();
    boolean permitted =
        u.getRole() == Role.ADMIN
            || u.getRole() == Role.STUDENT && u.getId().equals(studentId)
            || u.getRole() == Role.COMPANY
                && applications.existsByStudentIdAndOfferCompanyId(studentId, u.getId())
            || u.getRole() == Role.SUPERVISOR
                && internships.existsByStudentIdAndSupervisorId(studentId, u.getId());
    if (!permitted) throw ApiException.forbidden();
    return resumes.findByStudentId(studentId).orElseThrow(ApiException::missing);
  }

  @Transactional(readOnly = true)
  public ResumeView metadata(Long studentId) {
    return ApiMapper.resume(authorized(studentId));
  }

  @Transactional(readOnly = true)
  public byte[] download(Long studentId) {
    return storage.read(authorized(studentId).getStorageKey());
  }
}

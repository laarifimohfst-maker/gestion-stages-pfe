package com.gestionstages.backend.controller;

import com.gestionstages.backend.dto.Requests.*;
import com.gestionstages.backend.dto.Responses.*;
import com.gestionstages.backend.enums.*;
import com.gestionstages.backend.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/resumes")
@RequiredArgsConstructor
public class ResumeController {
  private final ResumeService resumes;

  @PutMapping(value = "/me", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  public ResumeView upload(@RequestPart("file") MultipartFile file) {
    return resumes.upload(file);
  }

  @DeleteMapping("/me")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete() {
    resumes.delete();
  }

  @GetMapping("/students/{studentId}")
  public ResumeView metadata(@PathVariable Long studentId) {
    return resumes.metadata(studentId);
  }

  @GetMapping("/students/{studentId}/download")
  public ResponseEntity<byte[]> download(@PathVariable Long studentId) {
    return ResponseEntity.ok()
        .contentType(MediaType.APPLICATION_PDF)
        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"cv.pdf\"")
        .header(HttpHeaders.CACHE_CONTROL, "no-store")
        .body(resumes.download(studentId));
  }
}

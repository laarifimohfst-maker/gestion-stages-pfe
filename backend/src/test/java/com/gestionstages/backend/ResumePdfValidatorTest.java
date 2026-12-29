package com.gestionstages.backend;

import static org.junit.jupiter.api.Assertions.*;

import com.gestionstages.backend.exception.ApiException;
import com.gestionstages.backend.service.ResumePdfValidator;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import org.apache.pdfbox.cos.*;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.encryption.*;
import org.apache.pdfbox.pdmodel.interactive.action.*;
import org.apache.pdfbox.pdmodel.interactive.annotation.*;
import org.apache.pdfbox.pdmodel.interactive.documentnavigation.destination.PDPageFitDestination;
import org.apache.pdfbox.pdmodel.interactive.documentnavigation.outline.*;
import org.apache.pdfbox.pdmodel.interactive.form.PDAcroForm;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpStatus;

class ResumePdfValidatorTest {
  @FunctionalInterface
  interface Setup {
    void configure(PDDocument doc) throws IOException;
  }

  static byte[] pdf(Setup setup) throws IOException {
    try (var doc = new PDDocument();
        var out = new ByteArrayOutputStream()) {
      doc.addPage(new PDPage());
      setup.configure(doc);
      doc.save(out);
      return out.toByteArray();
    }
  }

  static PDActionURI uri(String target) {
    var action = new PDActionURI();
    action.setURI(target);
    return action;
  }

  static void link(PDDocument doc, PDAction action) throws IOException {
    var link = new PDAnnotationLink();
    link.setAction(action);
    doc.getPage(0).getAnnotations().add(link);
  }

  static void rejects(byte[] bytes, String reason) {
    var error = assertThrows(ApiException.class, () -> ResumePdfValidator.validate(bytes));
    assertEquals(HttpStatus.BAD_REQUEST, error.getStatus());
    assertTrue(error.getMessage().contains(reason), error.getMessage());
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "https://www.linkedin.com/in/profil-demonstration",
        "http://portfolio.example.invalid/cv",
        "mailto:cv@example.invalid",
        "tel:+212600000000"
      })
  void acceptsOrdinaryCvLinks(String target) throws Exception {
    var bytes = pdf(doc -> link(doc, uri(target)));
    assertDoesNotThrow(() -> ResumePdfValidator.validate(bytes));
  }

  @Test
  void acceptsPlainPdfAndInternalNavigation() throws Exception {
    assertDoesNotThrow(() -> ResumePdfValidator.validate(pdf(doc -> {})));
    var bytes =
        pdf(
            doc -> {
              var destination = new PDPageFitDestination();
              destination.setPage(doc.getPage(0));
              doc.getDocumentCatalog().setOpenAction(destination);
              var direct = new PDAnnotationLink();
              direct.setDestination(destination);
              doc.getPage(0).getAnnotations().add(direct);
              var action = new PDActionGoTo();
              action.setDestination(destination);
              link(doc, action);
            });
    assertDoesNotThrow(() -> ResumePdfValidator.validate(bytes));
    var gotoOnOpen =
        pdf(
            doc -> {
              var destination = new PDPageFitDestination();
              destination.setPage(doc.getPage(0));
              var action = new PDActionGoTo();
              action.setDestination(destination);
              doc.getDocumentCatalog().setOpenAction(action);
            });
    assertDoesNotThrow(() -> ResumePdfValidator.validate(gotoOnOpen));
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "javascript:app.alert('test')",
        "file:///private/cv.txt",
        "data:text/html,test",
        "relative/path",
        "https:",
        ""
      })
  void rejectsUnsafeOrInvalidLinkTargets(String target) throws Exception {
    rejects(
        pdf(doc -> link(doc, uri(target))),
        target.equals("https:") ? "invalide" : "action interdite");
  }

  @Test
  void rejectsAutomaticExternalNavigationAndJavascript() throws Exception {
    rejects(
        pdf(doc -> doc.getDocumentCatalog().setOpenAction(uri("https://example.invalid"))),
        "action interdite");
    rejects(pdf(doc -> link(doc, new PDActionJavaScript("app.alert('test')"))), "action interdite");
    rejects(
        pdf(
            doc ->
                doc.getDocumentCatalog()
                    .setOpenAction(new PDActionJavaScript("app.alert('test')"))),
        "action interdite");
  }

  @Test
  void rejectsChainedAdditionalAndOutlineActions() throws Exception {
    rejects(
        pdf(
            doc -> {
              var action = uri("https://example.invalid");
              action
                  .getCOSObject()
                  .setItem(COSName.NEXT, new PDActionJavaScript("app.alert('test')"));
              link(doc, action);
            }),
        "action interdite");
    rejects(
        pdf(
            doc -> {
              var additional = new COSDictionary();
              additional.setItem(
                  COSName.getPDFName("O"), new PDActionJavaScript("app.alert('test')"));
              doc.getPage(0).getCOSObject().setItem(COSName.AA, additional);
            }),
        "action interdite");
    rejects(
        pdf(
            doc -> {
              var outline = new PDDocumentOutline();
              var item = new PDOutlineItem();
              item.setTitle("Lien de test");
              item.setAction(new PDActionJavaScript("app.alert('test')"));
              outline.addLast(item);
              doc.getDocumentCatalog().setDocumentOutline(outline);
            }),
        "action interdite");
  }

  @Test
  void rejectsAttachmentsFormsAndUnsupportedAnnotations() throws Exception {
    rejects(
        pdf(
            doc ->
                doc.getDocumentCatalog()
                    .getCOSObject()
                    .setItem(COSName.getPDFName("EF"), new COSDictionary())),
        "pièces jointes");
    rejects(pdf(doc -> doc.getDocumentCatalog().setAcroForm(new PDAcroForm(doc))), "formulaire");
    rejects(pdf(doc -> doc.getPage(0).getAnnotations().add(new PDAnnotationText())), "annotations");
  }

  @Test
  void rejectsEncryptedOrUnreadablePdfsWithSpecificMessages() throws Exception {
    rejects(
        pdf(
            doc ->
                doc.protect(
                    new StandardProtectionPolicy(
                        "owner-test", "reader-test", new AccessPermission()))),
        "protégé");
    rejects(
        pdf(
            doc ->
                doc.protect(
                    new StandardProtectionPolicy("owner-test", "", new AccessPermission()))),
        "protégé");
    rejects(new byte[] {1, 2, 3}, "invalide");
    rejects("%PDF-broken".getBytes(java.nio.charset.StandardCharsets.US_ASCII), "invalide");
    try (var doc = new PDDocument();
        var out = new ByteArrayOutputStream()) {
      doc.save(out);
      rejects(out.toByteArray(), "aucune page");
    }
  }
}

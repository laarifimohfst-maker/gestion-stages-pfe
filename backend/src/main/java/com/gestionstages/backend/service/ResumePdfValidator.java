package com.gestionstages.backend.service;

import com.gestionstages.backend.exception.ApiException;
import java.io.IOException;
import java.net.URI;
import java.util.ArrayDeque;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.Locale;
import java.util.Set;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.cos.*;
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException;
import org.apache.pdfbox.pdmodel.interactive.action.*;
import org.apache.pdfbox.pdmodel.interactive.annotation.PDAnnotationLink;
import org.springframework.http.HttpStatus;

/** Accept ordinary CV links without allowing executable or attached PDF content. */
public final class ResumePdfValidator {
  private static final Set<String> LINK_SCHEMES = Set.of("http", "https", "mailto", "tel");
  private static final Set<String> ACTION_TYPES =
      Set.of(
          "GoTo",
          "GoToR",
          "GoToE",
          "Launch",
          "Thread",
          "URI",
          "Sound",
          "Movie",
          "Hide",
          "Named",
          "SubmitForm",
          "ResetForm",
          "ImportData",
          "JavaScript",
          "SetOCGState",
          "Rendition",
          "Trans",
          "GoTo3DView");

  private ResumePdfValidator() {}

  public static void validate(byte[] bytes) {
    if (bytes.length < 5
        || bytes[0] != '%'
        || bytes[1] != 'P'
        || bytes[2] != 'D'
        || bytes[3] != 'F'
        || bytes[4] != '-') throw invalidPdf();
    try (var doc = Loader.loadPDF(bytes)) {
      if (doc.isEncrypted()) throw protectedPdf();
      if (doc.getNumberOfPages() < 1)
        throw rejected("Ce PDF ne contient aucune page. Exportez de nouveau votre CV en PDF.");
      var catalog = doc.getDocumentCatalog();
      if (catalog.getAcroForm() != null)
        throw rejected(
            "Ce PDF contient un formulaire interactif. Exportez une version PDF simple de votre CV.");
      var open = catalog.getOpenAction();
      if (open instanceof PDAction action && !(action instanceof PDActionGoTo))
        throw activeContent();
      var names = catalog.getNames();
      if (names != null && names.getJavaScript() != null) throw activeContent();
      if (names != null && names.getEmbeddedFiles() != null) throw attachments();
      for (var page : doc.getPages()) {
        for (var annotation : page.getAnnotations()) {
          if (!(annotation instanceof PDAnnotationLink link))
            throw rejected(
                "Ce PDF contient des annotations non prises en charge. Exportez une version PDF simple, sans commentaires ni formulaire.");
          var action = link.getAction();
          if (action != null) validateAction(action);
          else if (link.getCOSObject().containsKey(COSName.A)) throw activeContent();
        }
      }
      inspectObjects(catalog.getCOSObject());
    } catch (InvalidPasswordException e) {
      throw protectedPdf();
    } catch (IOException | RuntimeException e) {
      if (e instanceof ApiException api) throw api;
      throw invalidPdf();
    }
  }

  private static void validateAction(PDAction action) throws IOException {
    if (action == null || action.getCOSObject().containsKey(COSName.NEXT)) throw activeContent();
    if (action instanceof PDActionGoTo goTo && goTo.getDestination() != null) return;
    if (action instanceof PDActionURI link) {
      String target = link.getURI();
      if (target != null) {
        URI uri = URI.create(target);
        String scheme = uri.getScheme();
        if (scheme != null
            && LINK_SCHEMES.contains(scheme.toLowerCase(Locale.ROOT))
            && !uri.getRawSchemeSpecificPart().isBlank()) return;
      }
    }
    throw activeContent();
  }

  // Check reachable dictionaries too: actions may live in outlines or chained objects.
  // Identity tracking handles the cycles between pages, parents and destinations.
  private static void inspectObjects(COSBase root) throws IOException {
    Set<COSBase> seen = Collections.newSetFromMap(new IdentityHashMap<>());
    var pending = new ArrayDeque<COSBase>();
    pending.add(root);
    while (!pending.isEmpty()) {
      var value = pending.removeLast();
      if (!seen.add(value)) continue;
      if (seen.size() > 100000)
        throw rejected("Ce PDF est trop complexe. Exportez une version PDF simple de votre CV.");
      if (value instanceof COSObject reference) {
        if (reference.getObject() != null) pending.add(reference.getObject());
      } else if (value instanceof COSArray array) {
        for (var item : array) if (item != null) pending.add(item);
      } else if (value instanceof COSDictionary dictionary) {
        if (dictionary.containsKey(COSName.AA)) throw activeContent();
        if (dictionary.containsKey(COSName.getPDFName("EF"))
            || dictionary.containsKey(COSName.getPDFName("EmbeddedFiles"))) throw attachments();
        if (dictionary.containsKey(COSName.getPDFName("XFA"))
            || dictionary.containsKey(COSName.getPDFName("RichMediaContent")))
          throw activeContent();
        String subtype = dictionary.getNameAsString(COSName.S);
        if ("Action".equals(dictionary.getNameAsString(COSName.TYPE))
            || subtype != null && ACTION_TYPES.contains(subtype))
          validateAction(PDActionFactory.createAction(dictionary));
        for (var item : dictionary.getValues()) if (item != null) pending.add(item);
      }
    }
  }

  private static ApiException rejected(String message) {
    return new ApiException(HttpStatus.BAD_REQUEST, message);
  }

  private static ApiException invalidPdf() {
    return rejected(
        "Le fichier PDF est invalide ou illisible. Exportez de nouveau votre CV au format PDF.");
  }

  private static ApiException protectedPdf() {
    return rejected(
        "Ce PDF est chiffré ou protégé par un mot de passe. Exportez une copie non protégée.");
  }

  private static ApiException activeContent() {
    return rejected(
        "Ce PDF contient un script ou une action interdite. Exportez une version PDF simple de votre CV.");
  }

  private static ApiException attachments() {
    return rejected(
        "Ce PDF contient des pièces jointes. Exportez une version PDF simple sans fichier incorporé.");
  }
}

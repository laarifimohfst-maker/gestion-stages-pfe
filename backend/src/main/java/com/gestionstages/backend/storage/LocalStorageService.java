package com.gestionstages.backend.storage;

import java.io.IOException;
import java.nio.file.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.storage.type", havingValue = "local", matchIfMissing = true)
public class LocalStorageService implements StorageService {
  private final Path root;

  public LocalStorageService(@Value("${app.storage.local-path}") String root) throws IOException {
    this.root = Path.of(root).toAbsolutePath().normalize();
    Files.createDirectories(this.root);
  }

  private Path path(String key) {
    if (!key.matches("[a-f0-9-]{36}\\.pdf"))
      throw new IllegalArgumentException("Reference de fichier invalide");
    Path p = root.resolve(key).normalize();
    if (!p.startsWith(root) || Files.isSymbolicLink(p))
      throw new IllegalArgumentException("Reference de fichier invalide");
    return p;
  }

  @Override
  public void put(String key, byte[] bytes) {
    try {
      Files.write(path(key), bytes, StandardOpenOption.CREATE_NEW);
    } catch (IOException e) {
      throw new StorageException("Ecriture du fichier impossible", e);
    }
  }

  @Override
  public byte[] read(String key) {
    try {
      return Files.readAllBytes(path(key));
    } catch (IOException e) {
      throw new StorageException("Lecture du fichier impossible", e);
    }
  }

  @Override
  public void delete(String key) {
    try {
      Files.deleteIfExists(path(key));
    } catch (IOException e) {
      throw new StorageException("Suppression du fichier impossible", e);
    }
  }
}

package com.gestionstages.backend;

import static org.junit.jupiter.api.Assertions.*;

import com.gestionstages.backend.storage.*;
import java.nio.file.Path;
import java.util.UUID;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;

class StorageTest {
  @TempDir Path dir;

  @Test
  void localStorageRoundTripAndTraversal() throws Exception {
    var storage = new LocalStorageService(dir.toString());
    String key = UUID.randomUUID() + ".pdf";
    byte[] bytes = "%PDF-".getBytes();
    storage.put(key, bytes);
    assertArrayEquals(bytes, storage.read(key));
    assertThrows(StorageException.class, () -> storage.put(key, bytes));
    assertThrows(IllegalArgumentException.class, () -> storage.read("../private.pdf"));
    assertThrows(IllegalArgumentException.class, () -> storage.delete("C:/private.pdf"));
    storage.delete(key);
    storage.delete(key);
    assertThrows(StorageException.class, () -> storage.read(key));
  }
}

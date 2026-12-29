package com.gestionstages.backend.storage;

public interface StorageService {
  void put(String key, byte[] content);

  byte[] read(String key);

  void delete(String key);
}

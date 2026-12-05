### Ringkasan Hasil Evaluasi per Eksperimen

- **Skenario A - Kategori**: Performa terbaik diraih oleh **TF-IDF + SVM** (F1-Macro = `1.0000`, Accuracy = `1.0000`, Waktu inferensi = `0.0437 dtk`, Ukuran = `0.02 MB`). Inferensi tercepat oleh **TF-IDF + SVM** (`0.0437 dtk`).
- **Skenario A - Prioritas**: Performa terbaik diraih oleh **BiLSTM** (F1-Macro = `0.4936`, Accuracy = `0.4820`, Waktu inferensi = `0.0147 dtk`, Ukuran = `0.47 MB`). Inferensi tercepat oleh **BiLSTM** (`0.0147 dtk`).
- **Skenario B - Kategori**: Performa terbaik diraih oleh **IndoBERT** (F1-Macro = `0.7778`, Accuracy = `0.7725`, Waktu inferensi = `1.2217 dtk`, Ukuran = `475.42 MB`). Inferensi tercepat oleh **BiLSTM** (`0.0484 dtk`).

### Catatan Metodologis & Rekomendasi untuk System Engineer
- **Validitas Perbandingan:** Ketiga model telah dievaluasi menggunakan data testing yang identik pada setiap skenario.
- **Trade-off Deployment Website:** IndoBERT memiliki ukuran berkas paling besar (~464 MB per model) dibandingkan TF-IDF + SVM dan BiLSTM (<2 MB), sehingga perlu memastikan ketersediaan memori server/GPU pada Tahap 5.
- **Catatan Dataset Sintetis:** Apabila skor seluruh model sangat tinggi pada Skenario A dan menurun atau berbeda pada Skenario B, bandingkan perbedaan karakter split Skenario A vs B (termasuk audit overlap data pada Bagian 2) sebelum menyimpulkan kemampuan generalisasi pada keluhan dunia nyata.
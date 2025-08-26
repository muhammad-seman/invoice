// Invoice Generator Script
// Inisialisasi saat halaman dimuat
document.addEventListener('DOMContentLoaded', function() {
    generateInvoiceNumber();
    setCurrentDate();
    attachEventListeners();
    updatePreview();
});

// Generate nomor invoice acak (10 digit)
function generateInvoiceNumber() {
    const invoiceNumber = Math.floor(Math.random() * 9000000000) + 1000000000;
    document.getElementById('previewInvoiceNumber').textContent = invoiceNumber.toString();
}

// Set tanggal saat ini dengan timezone WITA
function setCurrentDate() {
    const now = new Date();
    // WITA adalah UTC+8
    const witaOffset = 8 * 60 * 60 * 1000;
    const witaTime = new Date(now.getTime() + witaOffset);
    
    const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    
    const day = String(witaTime.getUTCDate()).padStart(2, '0');
    const month = months[witaTime.getUTCMonth()];
    const year = witaTime.getUTCFullYear();
    
    const formattedDate = `${day} ${month} ${year}`;
    document.getElementById('previewDate').textContent = formattedDate;
}

// Attach event listeners ke semua input
function attachEventListeners() {
    // Input text dan textarea
    const inputs = document.querySelectorAll('input[type="text"], textarea, input[type="number"]');
    inputs.forEach(input => {
        input.addEventListener('input', handleChange);
        if (input.name === 'itemQty[]' || input.name === 'itemUnitPrice[]') {
            input.addEventListener('input', calculateRowTotal);
        }
    });
    
    // Logo upload
    document.getElementById('logoUpload').addEventListener('change', handleLogoUpload);
    
    // Item amount inputs (untuk kalkulasi)
    document.addEventListener('input', function(e) {
        if (e.target.name === 'itemQty[]' || e.target.name === 'itemUnitPrice[]') {
            calculateRowTotal(e);
        }
    });
}

// Handle perubahan pada input dan update preview
function handleChange(event) {
    const { name, id, value } = event.target;
    
    switch(id) {
        case 'invoiceTitle':
            document.getElementById('previewTitle').textContent = value || 'INVOICE';
            break;
        case 'providerInfo':
            document.getElementById('previewProviderInfo').textContent = value;
            break;
        case 'clientName':
            document.getElementById('previewClientName').textContent = value;
            break;
        case 'eventDescription':
            document.getElementById('previewEventDescription').textContent = value;
            break;
        case 'dpAmount':
            calculateTotals();
            break;
        case 'notes':
            updateNotesSection(value);
            break;
        case 'contactInfo':
            updateContactSection(value);
            break;
    }
    
    // Update items table jika ada perubahan pada deskripsi item
    if (name === 'itemDescription[]') {
        updateItemsPreview();
    }
}

// Handle upload logo
function handleLogoUpload(event) {
    const file = event.target.files[0];
    const logoPreview = document.getElementById('previewLogo');
    
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            logoPreview.src = e.target.result;
            logoPreview.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    } else {
        logoPreview.classList.add('hidden');
        logoPreview.src = '';
    }
}

// Tambah baris baru ke tabel items
function addRow() {
    const tbody = document.getElementById('itemsTable');
    const newRow = document.createElement('tr');
    const rowNumber = tbody.children.length + 1;
    
    newRow.innerHTML = `
        <td class="px-2 py-2 text-center text-sm font-medium bg-gray-50">${rowNumber}</td>
        <td class="px-2 py-2">
            <input type="text" name="itemDescription[]" placeholder="Nama barang/jasa..."
                   class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all duration-200 text-sm bg-white">
        </td>
        <td class="px-2 py-2">
            <input type="number" name="itemQty[]" placeholder="1" min="1" value="1"
                   class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all duration-200 text-sm bg-white">
        </td>
        <td class="px-2 py-2">
            <input type="number" name="itemUnitPrice[]" placeholder="0" min="0"
                   class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all duration-200 text-sm bg-white">
        </td>
        <td class="px-2 py-2">
            <input type="number" name="itemAmount[]" placeholder="0" min="0" readonly
                   class="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm text-gray-600 font-medium">
        </td>
        <td class="px-2 py-2">
            <button type="button" onclick="removeRow(this)" class="text-red-600 hover:text-red-800">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
            </button>
        </td>
    `;
    
    tbody.appendChild(newRow);
    
    // Attach event listeners ke input baru
    const newInputs = newRow.querySelectorAll('input');
    newInputs.forEach(input => {
        input.addEventListener('input', handleChange);
        if (input.name === 'itemQty[]' || input.name === 'itemUnitPrice[]') {
            input.addEventListener('input', calculateRowTotal);
        }
    });
    
    updateItemsPreview();
}

// Hapus baris dari tabel items
function removeRow(button) {
    const tbody = document.getElementById('itemsTable');
    if (tbody.children.length > 1) {
        button.closest('tr').remove();
        
        // Update row numbers
        Array.from(tbody.children).forEach((row, index) => {
            const numberCell = row.querySelector('td:first-child');
            numberCell.textContent = index + 1;
        });
        
        updateItemsPreview();
        calculateTotals();
    }
}

// Kalkulasi jumlah per baris (qty * unitPrice)
function calculateRowTotal(event) {
    const row = event.target.closest('tr');
    const qtyInput = row.querySelector('input[name="itemQty[]"]');
    const unitPriceInput = row.querySelector('input[name="itemUnitPrice[]"]');
    const amountInput = row.querySelector('input[name="itemAmount[]"]');
    
    const qty = parseFloat(qtyInput.value) || 0;
    const unitPrice = parseFloat(unitPriceInput.value) || 0;
    const amount = qty * unitPrice;
    
    amountInput.value = amount;
    
    updateItemsPreview();
    calculateTotals();
}

// Update preview tabel items
function updateItemsPreview() {
    const itemRows = document.querySelectorAll('#itemsTable tr');
    const previewTBody = document.getElementById('previewItemsTable');
    
    previewTBody.innerHTML = '';
    
    itemRows.forEach((row, index) => {
        const description = row.querySelector('input[name="itemDescription[]"]').value;
        const qty = parseFloat(row.querySelector('input[name="itemQty[]"]').value) || 0;
        const unitPrice = parseFloat(row.querySelector('input[name="itemUnitPrice[]"]').value) || 0;
        const amount = parseFloat(row.querySelector('input[name="itemAmount[]"]').value) || 0;
        
        if (description || qty > 0 || unitPrice > 0 || amount > 0) {
            const previewRow = document.createElement('tr');
            previewRow.innerHTML = `
                <td class="border border-gray-300 px-3 py-2 text-sm text-center font-medium">${index + 1}</td>
                <td class="border border-gray-300 px-3 py-2 text-sm">${description}</td>
                <td class="border border-gray-300 px-3 py-2 text-sm text-center">${qty}</td>
                <td class="border border-gray-300 px-3 py-2 text-sm text-right">${formatCurrency(unitPrice)}</td>
                <td class="border border-gray-300 px-3 py-2 text-sm text-right">${formatCurrency(amount)}</td>
            `;
            previewTBody.appendChild(previewRow);
        }
    });
    
    calculateTotals();
}

// Kalkulasi subtotal dan sisa pembayaran
function calculateTotals() {
    const itemAmounts = document.querySelectorAll('input[name="itemAmount[]"]');
    let subtotal = 0;
    
    itemAmounts.forEach(input => {
        subtotal += parseFloat(input.value) || 0;
    });
    
    const dpAmount = parseFloat(document.getElementById('dpAmount').value) || 0;
    const remaining = Math.max(0, subtotal - dpAmount);
    
    document.getElementById('previewSubtotal').textContent = formatCurrency(subtotal);
    document.getElementById('previewDP').textContent = formatCurrency(dpAmount);
    document.getElementById('previewRemaining').textContent = formatCurrency(remaining);
}

// Format mata uang ke Rupiah
function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

// Update section notes
function updateNotesSection(value) {
    const notesSection = document.getElementById('previewNotesSection');
    const notesContent = document.getElementById('previewNotes');
    
    if (value.trim()) {
        notesContent.textContent = value;
        notesSection.classList.remove('hidden');
    } else {
        notesSection.classList.add('hidden');
    }
}

// Update section contact info
function updateContactSection(value) {
    const contactSection = document.getElementById('previewContactSection');
    const contactContent = document.getElementById('previewContactInfo');
    
    if (value.trim()) {
        contactContent.textContent = value;
        contactSection.classList.remove('hidden');
    } else {
        contactSection.classList.add('hidden');
    }
}

// Update keseluruhan preview
function updatePreview() {
    // Trigger semua update
    document.querySelectorAll('input[type="text"], textarea, input[type="number"]').forEach(input => {
        if (input.value) {
            handleChange({ target: input });
        }
    });
    
    updateItemsPreview();
    calculateTotals();
}

// Generate dan download PDF
async function generatePDF() {
    const { jsPDF } = window.jspdf;
    
    // Ambil data untuk nama file
    const clientName = document.getElementById('clientName').value.trim() || 'Client';
    const today = new Date();
    const dateString = today.getFullYear() + 
                      String(today.getMonth() + 1).padStart(2, '0') + 
                      String(today.getDate()).padStart(2, '0');
    
    const fileName = `Invoice_${clientName.replace(/\s+/g, '_')}_${dateString}.pdf`;
    
    try {
        // Ambil element invoice preview
        const invoiceElement = document.getElementById('invoicePreview');
        
        // Konfigurasi html2canvas
        const canvas = await html2canvas(invoiceElement, {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            backgroundColor: '#ffffff',
            width: invoiceElement.scrollWidth,
            height: invoiceElement.scrollHeight
        });
        
        const imgData = canvas.toDataURL('image/png');
        
        // Buat PDF dengan jsPDF
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        // Hitung dimensi untuk fit ke A4
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = pdfWidth - 20; // margin 10mm di setiap sisi
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        // Jika tinggi melebihi halaman, scale down
        const finalWidth = imgHeight > pdfHeight - 20 ? (imgWidth * (pdfHeight - 20)) / imgHeight : imgWidth;
        const finalHeight = imgHeight > pdfHeight - 20 ? pdfHeight - 20 : imgHeight;
        
        // Posisi center
        const x = (pdfWidth - finalWidth) / 2;
        const y = 10;
        
        pdf.addImage(imgData, 'PNG', x, y, finalWidth, finalHeight);
        
        // Download PDF
        pdf.save(fileName);
        
        alert('PDF berhasil diunduh!');
        
    } catch (error) {
        console.error('Error generating PDF:', error);
        alert('Terjadi error saat generate PDF. Silakan coba lagi.');
    }
}

// Reset form ke kondisi awal
function resetForm() {
    if (confirm('Apakah Anda yakin ingin mereset semua data? Data yang sudah diinput akan hilang.')) {
        // Reset form
        document.getElementById('invoiceForm').reset();
        
        // Reset logo
        const logoPreview = document.getElementById('previewLogo');
        logoPreview.src = '';
        logoPreview.classList.add('hidden');
        
        // Reset tabel items ke 1 baris
        const tbody = document.getElementById('itemsTable');
        tbody.innerHTML = `
            <tr>
                <td class="px-2 py-2 text-center text-sm font-medium bg-gray-50">1</td>
                <td class="px-2 py-2">
                    <input type="text" name="itemDescription[]" placeholder="Nama barang/jasa..."
                           class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all duration-200 text-sm bg-white">
                </td>
                <td class="px-2 py-2">
                    <input type="number" name="itemQty[]" placeholder="1" min="1" value="1"
                           class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all duration-200 text-sm bg-white">
                </td>
                <td class="px-2 py-2">
                    <input type="number" name="itemUnitPrice[]" placeholder="0" min="0"
                           class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all duration-200 text-sm bg-white">
                </td>
                <td class="px-2 py-2">
                    <input type="number" name="itemAmount[]" placeholder="0" min="0" readonly
                           class="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm text-gray-600 font-medium">
                </td>
                <td class="px-2 py-2">
                    <button type="button" onclick="removeRow(this)" class="text-red-600 hover:text-red-800">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </td>
            </tr>
        `;
        
        // Generate nomor invoice dan tanggal baru
        generateInvoiceNumber();
        setCurrentDate();
        
        // Re-attach event listeners
        attachEventListeners();
        
        // Update preview
        updatePreview();
        
        alert('Form berhasil direset!');
    }
}
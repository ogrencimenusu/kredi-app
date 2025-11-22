import { useState } from 'react';
import './index.css';
import garantiLogo from './assets/garanti.png';
import akbankLogo from './assets/akbank.png';
import isbankLogo from './assets/isbank.png';
import vakifLogo from './assets/vakif.png';

interface FormData {
  taksitSayisi: string;
  krediHesabi: string;
  alinanKrediBorcu: string;
  faizOrani: string;
  toplamOdenenFaiz: string;
  saglikSigortasi: string;
  ilkOdemeTarihi: string;
  sonOdemeTarihi: string;
}

interface PaymentRow {
  ay: number;
  odemeTarihi: string;
  taksit: string;
  anapara: string;
  faiz: string;
  bsmv: string;
  bakiye: string;
}

interface Bank {
  id: string;
  name: string;
  logo: string;
  color: string;
}

const banks: Bank[] = [
  { id: 'garanti', name: 'Garanti BBVA', logo: garantiLogo, color: 'linear-gradient(135deg, #2ecc71 0%, #27ae60 100%)' },
  { id: 'akbank', name: 'Akbank', logo: akbankLogo, color: 'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)' },
  { id: 'isbank', name: 'İş Bankası', logo: isbankLogo, color: 'linear-gradient(135deg, #3498db 0%, #2980b9 100%)' },
  { id: 'vakif', name: 'Vakıfbank', logo: vakifLogo, color: 'linear-gradient(135deg, #f39c12 0%, #e67e22 100%)' },
];

function App() {
  const [selectedBank, setSelectedBank] = useState<Bank>(banks[0]);
  const [formData, setFormData] = useState<FormData>({
    taksitSayisi: '',
    krediHesabi: '1486 - 7917471',
    alinanKrediBorcu: '',
    faizOrani: '',
    toplamOdenenFaiz: '',
    saglikSigortasi: '',
    ilkOdemeTarihi: '',
    sonOdemeTarihi: '',
  });

  const [showResult, setShowResult] = useState(false);
  const [paymentPlan, setPaymentPlan] = useState<PaymentRow[]>([]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculatePaymentPlan = () => {
    // Validate required fields
    if (!formData.taksitSayisi || !formData.alinanKrediBorcu || !formData.faizOrani) {
      alert('Lütfen zorunlu alanları doldurun: Taksit Sayısı, Alınan Kredi Borcu, Faiz Oranı');
      return;
    }

    const taksitSayisi = parseInt(formData.taksitSayisi);
    const krediTutari = parseFloat(formData.alinanKrediBorcu.replace(/[.,\s]/g, ''));
    const faizOrani = parseFloat(formData.faizOrani.replace('%', '').replace(',', '.')) / 100;

    // Aylık faiz oranı (girilen değer zaten aylık faiz oranı)
    const aylikFaizOrani = faizOrani;

    // BSMV %5 (Banka ve Sigorta Muameleleri Vergisi) - faiz üzerinden
    const bsmvOrani = 0.05;

    // Eşit Taksit Hesaplama (Annuity Method)
    // Aylık ödeme formülü: P * [r(1+r)^n] / [(1+r)^n - 1]
    // BSMV dahil toplam faiz oranı
    const toplamFaizOrani = aylikFaizOrani * (1 + bsmvOrani);

    // Eşit aylık taksit tutarı
    let aylikTaksitBase: number;
    if (aylikFaizOrani === 0) {
      aylikTaksitBase = krediTutari / taksitSayisi;
    } else {
      aylikTaksitBase = krediTutari * (toplamFaizOrani * Math.pow(1 + toplamFaizOrani, taksitSayisi)) /
        (Math.pow(1 + toplamFaizOrani, taksitSayisi) - 1);
    }

    const plan: PaymentRow[] = [];
    let kalanBakiye = krediTutari;
    let toplamFaiz = 0;
    let toplamBsmv = 0;

    // İlk ödeme tarihi - eğer girilmemişse bugünden 1 ay sonra
    let ilkTarih: Date;
    if (formData.ilkOdemeTarihi) {
      // Date input YYYY-MM-DD formatında gelir
      ilkTarih = new Date(formData.ilkOdemeTarihi);
    } else {
      ilkTarih = new Date();
      ilkTarih.setMonth(ilkTarih.getMonth() + 1);
    }

    // Her ay için hesaplama
    for (let i = 1; i <= taksitSayisi; i++) {
      // Faiz hesaplama (kalan bakiye üzerinden)
      const faiz = kalanBakiye * aylikFaizOrani;
      const bsmv = faiz * bsmvOrani;

      // Anapara = Sabit Taksit - Faiz - BSMV
      const anapara = aylikTaksitBase - faiz - bsmv;

      // Toplam aylık ödeme
      const aylikTaksit = anapara + faiz + bsmv;

      kalanBakiye -= anapara;
      toplamFaiz += faiz;
      toplamBsmv += bsmv;

      // Tarihi hesapla
      const odemeTarihi = new Date(ilkTarih);
      odemeTarihi.setMonth(ilkTarih.getMonth() + (i - 1));
      const tarihStr = `${odemeTarihi.getDate().toString().padStart(2, '0')}.${(odemeTarihi.getMonth() + 1).toString().padStart(2, '0')}.${odemeTarihi.getFullYear()}`;

      plan.push({
        ay: i,
        odemeTarihi: tarihStr,
        taksit: formatCurrency(aylikTaksit),
        anapara: formatCurrency(anapara),
        faiz: formatCurrency(faiz),
        bsmv: formatCurrency(bsmv),
        bakiye: formatCurrency(Math.max(0, kalanBakiye))
      });
    }

    // Son ödeme tarihini hesapla
    const sonTarih = new Date(ilkTarih);
    sonTarih.setMonth(ilkTarih.getMonth() + (taksitSayisi - 1));
    const sonTarihStr = `${sonTarih.getDate().toString().padStart(2, '0')}.${(sonTarih.getMonth() + 1).toString().padStart(2, '0')}.${sonTarih.getFullYear()}`;

    // Form verilerini güncelle (hesaplanan değerlerle)
    setFormData(prev => ({
      ...prev,
      toplamOdenenFaiz: formatCurrency(toplamFaiz + toplamBsmv).replace(' TL', ''),
      sonOdemeTarihi: sonTarihStr,
      ilkOdemeTarihi: formData.ilkOdemeTarihi || `${ilkTarih.getDate().toString().padStart(2, '0')}.${(ilkTarih.getMonth() + 1).toString().padStart(2, '0')}.${ilkTarih.getFullYear()}`
    }));

    setPaymentPlan(plan);
    setShowResult(true);
  };

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value) + ' TL';
  };

  const formatDateForDisplay = (dateStr: string): string => {
    if (!dateStr) return '';
    // YYYY-MM-DD formatından DD.MM.YYYY formatına çevir
    const date = new Date(dateStr);
    return `${date.getDate().toString().padStart(2, '0')}.${(date.getMonth() + 1).toString().padStart(2, '0')}.${date.getFullYear()}`;
  };

  const handlePrint = () => {
    window.print();
  };

  const calculateTotals = () => {
    let totalTaksit = 0;
    let totalAnapara = 0;
    let totalFaiz = 0;
    let totalBsmv = 0;

    paymentPlan.forEach(row => {
      totalTaksit += parseFloat(row.taksit.replace(/[.,\sTL]/g, '')) / 100;
      totalAnapara += parseFloat(row.anapara.replace(/[.,\sTL]/g, '')) / 100;
      totalFaiz += parseFloat(row.faiz.replace(/[.,\sTL]/g, '')) / 100;
      totalBsmv += parseFloat(row.bsmv.replace(/[.,\sTL]/g, '')) / 100;
    });

    return {
      taksit: formatCurrency(totalTaksit),
      anapara: formatCurrency(totalAnapara),
      faiz: formatCurrency(totalFaiz),
      bsmv: formatCurrency(totalBsmv)
    };
  };

  return (
    <div className="app">
      <header className="header">
        <h1>💳 Kredi Ödeme Planı</h1>
        <p>Kredi bilgilerinizi girerek detaylı ödeme planınızı oluşturun</p>
      </header>

      <div className="form-container">
        <div className="form-grid">
          <div className="form-group bank-select-group">
            <label htmlFor="bankSelect">Banka Seçimi *</label>
            <select
              id="bankSelect"
              value={selectedBank.id}
              onChange={(e) => {
                const bank = banks.find(b => b.id === e.target.value);
                if (bank) setSelectedBank(bank);
              }}
              className="bank-select"
            >
              {banks.map(bank => (
                <option key={bank.id} value={bank.id}>
                  {bank.name}
                </option>
              ))}
            </select>
          </div>


          <div className="form-group">
            <label htmlFor="taksitSayisi">Taksit Sayısı *</label>
            <input
              type="number"
              id="taksitSayisi"
              name="taksitSayisi"
              value={formData.taksitSayisi}
              onChange={handleInputChange}
              placeholder="36"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="krediHesabi">Kredi Hesabı (Opsiyonel)</label>
            <input
              type="text"
              id="krediHesabi"
              name="krediHesabi"
              value={formData.krediHesabi}
              onChange={handleInputChange}
              placeholder="1486 - 7917471"
            />
          </div>

          <div className="form-group">
            <label htmlFor="alinanKrediBorcu">Alınan Kredi Borcu (TL) *</label>
            <input
              type="text"
              id="alinanKrediBorcu"
              name="alinanKrediBorcu"
              value={formData.alinanKrediBorcu}
              onChange={handleInputChange}
              placeholder="700000"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="faizOrani">Aylık Faiz Oranı (%) *</label>
            <input
              type="text"
              id="faizOrani"
              name="faizOrani"
              value={formData.faizOrani}
              onChange={handleInputChange}
              placeholder="5.49"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="toplamOdenenFaiz">Toplam Ödenen Faiz + BSMV (Otomatik)</label>
            <input
              type="text"
              id="toplamOdenenFaiz"
              name="toplamOdenenFaiz"
              value={formData.toplamOdenenFaiz}
              onChange={handleInputChange}
              placeholder="Otomatik hesaplanacak"
              readOnly
            />
          </div>

          <div className="form-group">
            <label htmlFor="saglikSigortasi">Sağlık Sigortası Ödenen Toplam (TL)</label>
            <input
              type="text"
              id="saglikSigortasi"
              name="saglikSigortasi"
              value={formData.saglikSigortasi}
              onChange={handleInputChange}
              placeholder="29.578,00"
            />
          </div>

          <div className="form-group">
            <label htmlFor="ilkOdemeTarihi">İlk Ödeme Tarihi (Opsiyonel)</label>
            <input
              type="date"
              id="ilkOdemeTarihi"
              name="ilkOdemeTarihi"
              value={formData.ilkOdemeTarihi}
              onChange={handleInputChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="sonOdemeTarihi">Son Ödeme Tarihi (Otomatik)</label>
            <input
              type="text"
              id="sonOdemeTarihi"
              name="sonOdemeTarihi"
              value={formData.sonOdemeTarihi}
              onChange={handleInputChange}
              placeholder="Otomatik hesaplanacak"
              readOnly
            />
          </div>
        </div>

        <button className="btn-generate" onClick={calculatePaymentPlan}>
          📊 Ödeme Planı Oluştur
        </button>
      </div>

      {showResult && (
        <div className="result-container">
          <div className="result-actions">
            <button className="btn-print" onClick={handlePrint}>
              🖨️ Yazdır
            </button>
          </div>

          <div className="document">
            <img
              src={selectedBank.logo}
              alt={selectedBank.name}
              className="logo"
            />

            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">Kredi Hesabı:</span> {formData.krediHesabi}
              </div>
              <div className="info-item">
                <span className="info-label">Alınan Kredi Borcu:</span> {formData.alinanKrediBorcu} TL
              </div>
              <div className="info-item">
                <span className="info-label">Faiz Oranı (%):</span> {formData.faizOrani}
              </div>
              <div className="info-item">
                <span className="info-label">Toplam ödenen faiz + BSMV:</span> {formData.toplamOdenenFaiz} TL
              </div>
              <div className="info-item">
                <span className="info-label">Sağlık Sigortası ödenen toplam:</span> {formData.saglikSigortasi} TL
              </div>
              <div className="info-item"></div>
              <div className="info-item">
                <span className="info-label">İlk Ödeme Tarihi:</span> {formatDateForDisplay(formData.ilkOdemeTarihi)}
              </div>
              <div className="info-item">
                <span className="info-label">Son Ödeme Tarihi:</span> {formData.sonOdemeTarihi}
              </div>
            </div>

            <h3 className="section-title" style={{ background: selectedBank.color }}>Ödeme Planı</h3>

            <table>
              <thead>
                <tr>
                  <th>Ay</th>
                  <th>Ödeme Tarihi</th>
                  <th>Taksit</th>
                  <th>Anapara</th>
                  <th>Faiz</th>
                  <th>BSMV</th>
                  <th>Bakiye</th>
                </tr>
              </thead>
              <tbody>
                {paymentPlan.map((row) => (
                  <tr key={row.ay}>
                    <td>{row.ay}</td>
                    <td>{row.odemeTarihi}</td>
                    <td>{row.taksit}</td>
                    <td>{row.anapara}</td>
                    <td>{row.faiz}</td>
                    <td>{row.bsmv}</td>
                    <td>{row.bakiye}</td>
                  </tr>
                ))}
                <tr className="total-row">
                  <td></td>
                  <td></td>
                  <td>{calculateTotals().taksit}</td>
                  <td>{calculateTotals().anapara}</td>
                  <td>{calculateTotals().faiz}</td>
                  <td>{calculateTotals().bsmv}</td>
                  <td>0,00 TL</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

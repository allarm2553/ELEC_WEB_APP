/**
 * Active Filter Circuits Learning Lab (Op-Amp 741 Active Filters)
 * Google Apps Script Server Code (Code.gs)
 * For collecting student experiment results, design calculations, and quiz scores
 */

function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('index')
      .setTitle('แอปการเรียนรู้วงจรกรองความถี่แบบแอคทีฟ (Op-Amp 741) — Active Filter Lab')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var result = saveActiveFilterToSheet(data);
    return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({success:false, message:err.toString()}))
        .setMimeType(ContentService.MimeType.JSON);
  }
}

function getOrCreateActiveFilterSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetName = 'ActiveFilter Learning Log';
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow([
      'Timestamp (วัน-เวลา)',
      'Student Name (ชื่อผู้เรียน)',
      'Class (ชั้น/กลุ่ม)',
      'Activity (กิจกรรม)',
      'Score (คะแนน)',
      'Topology (ชนิดวงจร)',
      'Cutoff/Center Freq (fc/f0)',
      'Passband Gain (Av)',
      'Roll-off Slope',
      'Note (หมายเหตุ)'
    ]);
    var range = sheet.getRange(1, 1, 1, 10);
    range.setFontWeight('bold');
    range.setBackground('#0f172a');
    range.setFontColor('#f8fafc');
    range.setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    for (var i = 1; i <= 10; i++) sheet.autoResizeColumn(i);
  }
  return sheet;
}

function saveActiveFilterToSheet(data) {
  try {
    var sheet = getOrCreateActiveFilterSheet();
    var timestamp = new Date();
    sheet.appendRow([
      timestamp,
      data.student || 'นักศึกษา',
      data.class || '',
      data.activity || 'Active Filter Lab (Op-Amp 741)',
      data.result || '',
      data.topology || '-',
      data.fc || '-',
      data.gain || '-',
      data.slope || '-',
      data.note || ''
    ]);
    return { success: true, message: 'บันทึกข้อมูลเรียบร้อยแล้ว' };
  } catch(err) {
    return { success: false, message: err.toString() };
  }
}

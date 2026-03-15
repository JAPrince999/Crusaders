import { jsPDF } from 'jspdf';
import { TimelineEvent, ChatMessage } from '../types';

export const generateReport = async (timeline: TimelineEvent[], chat: ChatMessage[], reconReport?: string) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - (margin * 2);
  
  let y = 30;

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
      return true;
    }
    return false;
  };

  // --- Title Page ---
  doc.setFillColor(5, 5, 5);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  
  doc.setFontSize(28);
  doc.setTextColor(0, 255, 65); // Cyber Green
  doc.text('CRUSADERS', pageWidth / 2, 80, { align: 'center' });
  
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('PENETRATION TESTING SESSION REPORT', pageWidth / 2, 100, { align: 'center' });
  
  doc.setDrawColor(0, 255, 65);
  doc.setLineWidth(1);
  doc.line(margin, 110, pageWidth - margin, 110);
  
  doc.setFontSize(12);
  doc.setTextColor(150, 150, 150);
  doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth / 2, 130, { align: 'center' });
  doc.text(`Session ID: ${Math.random().toString(36).substring(7).toUpperCase()}`, pageWidth / 2, 140, { align: 'center' });

  doc.addPage();
  doc.setTextColor(0, 0, 0);
  y = margin;

  // --- 1. Executive Summary ---
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Executive Summary', margin, y);
  y += 10;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const summary = 'This document provides a comprehensive overview of the security testing session conducted using the Crusaders AI-Powered Security Co-Pilot. The session involved real-time analysis of system states, log files, and terminal outputs. AI-driven insights were utilized to identify potential vulnerabilities and suggest remediation steps.';
  const splitSummary = doc.splitTextToSize(summary, contentWidth);
  doc.text(splitSummary, margin, y);
  y += (splitSummary.length * 5) + 15;

  // --- 2. Session Timeline ---
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Session Timeline', margin, y);
  y += 10;

  timeline.forEach((event) => {
    checkPageBreak(15);
    
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.setFont('helvetica', 'italic');
    doc.text(event.timestamp.toLocaleTimeString(), margin, y);
    
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    const typeLabel = `[${event.type.toUpperCase()}]`;
    doc.text(typeLabel, margin + 20, y);
    
    doc.setFont('helvetica', 'normal');
    const content = event.content;
    const splitContent = doc.splitTextToSize(content, contentWidth - 50);
    doc.text(splitContent, margin + 50, y);
    
    y += (splitContent.length * 5) + 2;

    if (event.details) {
      const details = `Details: ${event.details}`;
      const splitDetails = doc.splitTextToSize(details, contentWidth - 60);
      checkPageBreak(splitDetails.length * 4);
      doc.setFontSize(8);
      doc.setTextColor(80, 80, 80);
      doc.text(splitDetails, margin + 50, y);
      y += (splitDetails.length * 4) + 4;
    }
    y += 2;
  });

  y += 10;

  // --- 3. Findings & Evidence (Screenshots) ---
  checkPageBreak(20);
  doc.setFontSize(16);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.text('3. Findings & Evidence', margin, y);
  y += 15;

  for (let i = 0; i < chat.length; i++) {
    const msg = chat[i];
    if (msg.role === 'user' && msg.image) {
      // Found a screenshot
      checkPageBreak(100); // Reserve space for image and text
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(`Finding #${Math.floor(i/2) + 1}: Screenshot Evidence`, margin, y);
      y += 8;

      // Add Image
      try {
        const imgProps = doc.getImageProperties(msg.image);
        const imgWidth = contentWidth;
        const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
        
        // If image is too tall, scale it down
        let finalHeight = imgHeight;
        let finalWidth = imgWidth;
        if (finalHeight > 100) {
          finalHeight = 100;
          finalWidth = (imgProps.width * finalHeight) / imgProps.height;
        }

        checkPageBreak(finalHeight + 10);
        doc.addImage(msg.image, 'PNG', margin + (contentWidth - finalWidth) / 2, y, finalWidth, finalHeight);
        y += finalHeight + 10;
      } catch (e) {
        console.error("Error adding image to PDF", e);
        doc.text("[Error rendering screenshot]", margin, y);
        y += 10;
      }

      // Add associated analysis (usually the next message)
      const nextMsg = chat[i + 1];
      if (nextMsg && nextMsg.role === 'assistant') {
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('AI Analysis:', margin, y);
        y += 6;
        
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        const analysis = nextMsg.content;
        const splitAnalysis = doc.splitTextToSize(analysis, contentWidth);
        
        // Handle long analysis with multiple page breaks if needed
        for (const line of splitAnalysis) {
          if (checkPageBreak(5)) {
            // If we broke page, we might want to repeat the "Analysis (cont.)" header
            doc.setFontSize(9);
            doc.setFont('helvetica', 'italic');
            doc.text('Analysis (continued)...', margin, y);
            y += 6;
            doc.setFont('helvetica', 'normal');
          }
          doc.text(line, margin, y);
          y += 5;
        }
        y += 10;
      }
    }
  }

  // --- 4. Auto-Recon Report (If available) ---
  if (reconReport) {
    doc.addPage();
    y = margin;
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('4. Auto-Reconnaissance Report', margin, y);
    y += 10;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const splitRecon = doc.splitTextToSize(reconReport, contentWidth);
    for (const line of splitRecon) {
      if (checkPageBreak(5)) {
        doc.setFontSize(9);
        doc.setFont('helvetica', 'italic');
        doc.text('Recon Report (continued)...', margin, y);
        y += 6;
        doc.setFont('helvetica', 'normal');
      }
      doc.text(line, margin, y);
      y += 5;
    }
    y += 10;
  }

  // --- 5. Conclusion & Recommendations ---
  checkPageBreak(40);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`${reconReport ? '5' : '4'}. Conclusion`, margin, y);
  y += 10;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const conclusion = 'The session highlights several areas of interest. It is recommended to review the findings above and implement the suggested terminal commands and security patches. Crusader AI analysis should be verified by a human analyst before final implementation in production environments.';
  const splitConclusion = doc.splitTextToSize(conclusion, contentWidth);
  doc.text(splitConclusion, margin, y);

  // Save the PDF
  doc.save(`Crusader_Session_Report_${Date.now()}.pdf`);
};

export const generateReconPDF = (target: string, report: string) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - (margin * 2);

  let y = 30;

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
      return true;
    }
    return false;
  };

  // --- Title Page ---
  doc.setFillColor(5, 5, 5);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  
  doc.setFontSize(28);
  doc.setTextColor(0, 255, 65); // Cyber Green
  doc.text('CRUSADERS', pageWidth / 2, 80, { align: 'center' });
  
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('AUTO-RECONNAISSANCE REPORT', pageWidth / 2, 100, { align: 'center' });
  
  doc.setFontSize(14);
  doc.setTextColor(150, 150, 150);
  doc.text(`Target: ${target}`, pageWidth / 2, 115, { align: 'center' });
  
  doc.setDrawColor(0, 255, 65);
  doc.setLineWidth(1);
  doc.line(margin, 125, pageWidth - margin, 125);
  
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth / 2, 140, { align: 'center' });

  doc.addPage();
  doc.setTextColor(0, 0, 0);
  y = margin;

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Reconnaissance Findings', margin, y);
  y += 15;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const splitReport = doc.splitTextToSize(report, contentWidth);
  
  for (const line of splitReport) {
    if (checkPageBreak(6)) {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.text('Continued...', margin, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
    }
    doc.text(line, margin, y);
    y += 5;
  }

  doc.save(`Crusader_Recon_Report_${target.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.pdf`);
};

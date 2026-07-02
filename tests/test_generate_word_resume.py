import pytest
from unittest.mock import patch, MagicMock
from generate_word_resume import create_resume

@patch('generate_word_resume.Document')
def test_create_resume_calls_methods(mock_document_class):
    # Arrange
    mock_doc_instance = MagicMock()
    mock_document_class.return_value = mock_doc_instance

    # Act
    create_resume()

    # Assert
    mock_doc_instance.save.assert_called_once_with('Pawan_Tiwari_Resume.docx')
    assert mock_doc_instance.add_heading.call_count >= 4
    assert mock_doc_instance.add_paragraph.call_count >= 10

@patch('docx.document.Document.save')
def test_create_resume_valid_execution(mock_save):
    # Act
    create_resume()

    # Assert
    mock_save.assert_called_once_with('Pawan_Tiwari_Resume.docx')
